# ── Stage 1: Build ────────────────────────────────────────────────────────────
# Uses the official Maven image so we don't need Maven on the host.
FROM maven:3.9-amazoncorretto-17 AS build
WORKDIR /app

# Cache the dependency layer separately so Docker can reuse it when only
# source code changes (not pom.xml).
COPY pom.xml .
RUN mvn dependency:go-offline -q

# Copy source and build (skipping tests — tests run in CI, not in Docker build)
COPY src ./src
RUN mvn package -DskipTests -q

# ── Stage 2: Runtime ──────────────────────────────────────────────────────────
# Slim JRE image — no compiler, no Maven, much smaller final image.
FROM amazoncorretto:17-alpine
WORKDIR /app

# Install image processing tools (heif-convert for HEIC/HEIF → JPEG conversion)
RUN apk add --no-cache libheif-tools

# Run as non-root for security
RUN addgroup -S spring && adduser -S spring -G spring

# Create uploads directory owned by spring so the app can write to it.
# Must be done before USER spring. When Docker mounts a named volume over
# this path, it seeds the volume with this directory's content+ownership.
RUN mkdir -p /app/uploads && chown spring:spring /app/uploads

USER spring

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8081

ENTRYPOINT ["java", "-jar", "app.jar"]
