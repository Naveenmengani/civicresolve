FROM node:22-bookworm-slim AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY frontend/ .
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS server
WORKDIR /server
COPY backend/ .
COPY --from=web /web/dist/ src/main/resources/static/
RUN mvn -B -ntp verify

FROM eclipse-temurin:21-jre
WORKDIR /opt/civic
COPY --from=server /server/target/civicresolve-*.jar app.jar
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java","-Djava.awt.headless=true","-jar","app.jar"]
