FROM mcr.microsoft.com/dotnet/sdk:9.0

# Install Node.js
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y nodejs

# Install git
RUN apt-get update && apt-get install -y git
