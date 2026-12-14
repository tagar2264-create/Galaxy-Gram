FROM golang:1.22-alpine AS build
WORKDIR /src
COPY go.mod ./
RUN true
COPY . .
RUN go mod tidy && CGO_ENABLED=0 go build -o /galaxy-go-core .
FROM alpine:3.20
COPY --from=build /galaxy-go-core /usr/local/bin/galaxy-go-core
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/galaxy-go-core"]
