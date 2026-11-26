using System.Security.Claims;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Lectoescritura.Api.Auth;
using Lectoescritura.Api.Data;
using Lectoescritura.Api.Domain;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;

// ---------- Base de datos: Sqlite en desarrollo, Postgres en producción ----------
builder.Services.AddDbContext<AppDbContext>(o =>
{
    var cs = config.GetConnectionString("Default")
             ?? throw new InvalidOperationException("Falta ConnectionStrings:Default.");
    if ((config["Database:Provider"] ?? "Sqlite").Equals("Postgres", StringComparison.OrdinalIgnoreCase))
        o.UseNpgsql(ConexionPostgres.Normalizar(cs));
    else
        o.UseSqlite(cs);
});

// ---------- Identity + JWT ----------
builder.Services.AddIdentityCore<AppUser>(o =>
    {
        o.Password.RequiredLength = 8;
        o.Password.RequireNonAlphanumeric = false;
        o.Password.RequireUppercase = false;
        o.User.RequireUniqueEmail = false; // los niños no tienen correo
        o.User.AllowedUserNameCharacters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-";
        o.Lockout.MaxFailedAccessAttempts = 5;
        o.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(10);
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>();

var jwt = config.GetSection("Jwt").Get<JwtOptions>() ?? new JwtOptions();
jwt.Validar();
builder.Services.Configure<JwtOptions>(config.GetSection("Jwt"));
builder.Services.AddSingleton<ITokenService, TokenService>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,
            ValidateAudience = true,
            ValidAudience = jwt.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
        };
        // Una cuenta desactivada deja de funcionar de inmediato, aunque su token siga vigente.
        o.Events = new JwtBearerEvents
        {
            OnTokenValidated = async ctx =>
            {
                var id = ctx.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                var db = ctx.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                var activo = id is not null && await db.Users.AsNoTracking().AnyAsync(u => u.Id == id && u.Activo);
                if (!activo) ctx.Fail("Cuenta inactiva o inexistente.");
            },
        };
    });
builder.Services.AddAuthorization();

// ---------- Límite de intentos en login y registro ----------
var limiteAuth = config.GetValue("RateLimit:AuthPorMinuto", 120);
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "desconocida",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = limiteAuth, Window = TimeSpan.FromMinutes(1) }));
});

// ---------- Detrás de un proxy (Render, Azure, Nginx): HTTPS e IP real del cliente ----------
// Sin esto, el límite de intentos vería una sola IP (la del proxy) para todos los usuarios.
if (config.GetValue<bool>("ForwardedHeaders:Habilitado"))
    builder.Services.Configure<ForwardedHeadersOptions>(o =>
    {
        o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        // El proxy de la plataforma no está en una red conocida de antemano. Solo activa esto si el servicio
        // únicamente es accesible a través de ese proxy.
        o.KnownIPNetworks.Clear();
        o.KnownProxies.Clear();
        o.ForwardLimit = config.GetValue("ForwardedHeaders:Saltos", 1);
    });

// ---------- CORS para el frontend ----------
var origenes = config.GetSection("Cors:Origenes").Get<string[]>() ?? [];
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
{
    if (origenes.Length > 0) p.WithOrigins(origenes).AllowAnyHeader().AllowAnyMethod();
}));

// ---------- API ----------
builder.Services.AddControllers().AddJsonOptions(o =>
    // Enums como texto ("Primero", "Aprobado"); se rechazan los números.
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.AddProblemDetails();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
    o.SwaggerDoc("v1", new OpenApiInfo { Title = "API de lectoescritura infantil", Version = "v1" });
    o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Pega el token que devuelve /api/auth/login.",
    });
    o.AddSecurityRequirement(doc => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", doc)] = [],
    });
});
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
    await DbInitializer.InicializarAsync(scope.ServiceProvider, config, app.Logger);

if (config.GetValue<bool>("ForwardedHeaders:Habilitado")) app.UseForwardedHeaders();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler();
    app.UseHsts();
    app.UseHttpsRedirection();
}
if (app.Environment.IsDevelopment() || config.GetValue<bool>("Swagger:Habilitado"))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["X-Content-Type-Options"] = "nosniff";
    h["X-Frame-Options"] = "DENY";
    h["Referrer-Policy"] = "same-origin";
    await next();
});

// El frontend compilado (web/dist) se copia a wwwroot y se sirve desde aquí.
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/salud").AllowAnonymous();
// Cualquier ruta que no sea de la API ni un archivo devuelve la aplicación React (navegación del lado del cliente).
app.MapFallback(ctx =>
{
    if (ctx.Request.Path.StartsWithSegments("/api")) { ctx.Response.StatusCode = StatusCodes.Status404NotFound; return Task.CompletedTask; }
    ctx.Response.ContentType = "text/html; charset=utf-8";
    var indice = Path.Combine(app.Environment.WebRootPath ?? "", "index.html");
    if (!File.Exists(indice)) { ctx.Response.StatusCode = StatusCodes.Status404NotFound; return Task.CompletedTask; }
    return ctx.Response.SendFileAsync(indice);
});
app.Run();

public partial class Program;
