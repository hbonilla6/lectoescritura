using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Lectoescritura.Api.Domain;
using Microsoft.IdentityModel.Tokens;

namespace Lectoescritura.Api.Auth;

public class JwtOptions
{
    public string Key { get; set; } = "";
    public string Issuer { get; set; } = "lectoescritura-api";
    public string Audience { get; set; } = "lectoescritura-web";
    public int MinutosExpiracion { get; set; } = 120;

    public void Validar()
    {
        if (Encoding.UTF8.GetByteCount(Key) < 32)
            throw new InvalidOperationException(
                "Jwt:Key debe tener al menos 32 caracteres. Defínela con la variable de entorno Jwt__Key.");
    }
}

public interface ITokenService
{
    (string Token, DateTime ExpiraUtc) Crear(AppUser usuario, IEnumerable<string> roles);
}

public class TokenService(Microsoft.Extensions.Options.IOptions<JwtOptions> opciones) : ITokenService
{
    private readonly JwtOptions _o = opciones.Value;

    public (string Token, DateTime ExpiraUtc) Crear(AppUser usuario, IEnumerable<string> roles)
    {
        var expira = DateTime.UtcNow.AddMinutes(_o.MinutosExpiracion);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, usuario.Id),
            new(ClaimTypes.NameIdentifier, usuario.Id),
            new(ClaimTypes.Name, usuario.UserName ?? ""),
            new("nombre", usuario.NombreCompleto),
        };
        claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));

        var credenciales = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_o.Key)), SecurityAlgorithms.HmacSha256);
        var jwt = new JwtSecurityToken(_o.Issuer, _o.Audience, claims, expires: expira, signingCredentials: credenciales);
        return (new JwtSecurityTokenHandler().WriteToken(jwt), expira);
    }
}
