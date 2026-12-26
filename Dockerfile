# Stage 1: Build Angular UI
FROM node:22-alpine AS ui-build
WORKDIR /src/syllabus-ui
COPY syllabus-ui/package*.json ./
RUN npm ci
COPY syllabus-ui/ .
RUN npx ng build --configuration production

# Stage 2: Build & publish .NET 10 API
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api-build
WORKDIR /src
COPY Syllabus/Syllabus/Syllabus.csproj ./Syllabus/Syllabus/
RUN dotnet restore Syllabus/Syllabus/Syllabus.csproj
COPY Syllabus/ ./Syllabus/
RUN dotnet publish Syllabus/Syllabus/Syllabus.csproj -c Release -o /app/publish

# Stage 3: Runtime with Angular browser output copied into wwwroot
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api-build /app/publish .
COPY --from=ui-build /src/syllabus-ui/dist/syllabus-ui/browser ./wwwroot

ENV ASPNETCORE_URLS=http://+:10000
EXPOSE 10000
ENTRYPOINT ["dotnet", "Syllabus.dll"]