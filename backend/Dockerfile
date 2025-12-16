FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY ["CycleTracker.API.csproj", "./"]
RUN dotnet restore "CycleTracker.API.csproj"
COPY . .
WORKDIR "/src/."
RUN dotnet build "CycleTracker.API.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "CycleTracker.API.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .
EXPOSE 8081
ENTRYPOINT ["dotnet", "CycleTracker.API.dll"]
