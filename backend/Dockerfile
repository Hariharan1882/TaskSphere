FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY settings.xml pom.xml ./
COPY src ./src
RUN mvn -B -s settings.xml package -DskipTests \
    -Dmaven.wagon.http.retryHandler.count=5 \
    -Dmaven.wagon.http.pool=false

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
RUN mkdir -p /app/uploads
ENV JAVA_OPTS="-Xmx384m -Xms128m"
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
