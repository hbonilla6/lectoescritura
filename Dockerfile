# Imagen única: compila el frontend (React) y la API (.NET), y la API sirve ambos.
FROM node:22-alpine AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY src/Lectoescritura.Api/Lectoescritura.Api.csproj src/Lectoescritura.Api/
RUN dotnet restore src/Lectoescritura.Api
COPY src/ src/
RUN dotnet publish src/Lectoescritura.Api -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out .
COPY --from=web /web/dist ./wwwroot
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    Database__Provider=Postgres
EXPOSE 8080
# La imagen de ASP.NET incluye el usuario sin privilegios "app".
USER app
ENTRYPOINT ["dotnet", "Lectoescritura.Api.dll"]
