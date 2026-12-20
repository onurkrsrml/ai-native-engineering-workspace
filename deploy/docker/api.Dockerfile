FROM mcr.microsoft.com/dotnet/sdk:10.0.405 AS build
WORKDIR /work
COPY global.json Directory.*.props ./
COPY src/backend src/backend
RUN --mount=type=cache,target=/root/.nuget/packages dotnet restore src/backend/ITInventory.WebAPI --locked-mode && dotnet publish src/backend/ITInventory.WebAPI --no-restore -o /out
FROM mcr.microsoft.com/dotnet/aspnet:10.0.16
WORKDIR /app
COPY --from=build /out .
USER $APP_UID
ENTRYPOINT ["dotnet","ITInventory.WebAPI.dll"]
