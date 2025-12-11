# Настройка бэкенда за nginx для Google OAuth

## Проблема

Когда приложение находится за nginx (который выполняет роль прокси и SSL termination), а само приложение использует обычный HTTP, необходимо правильно пробрасывать заголовки для корректной генерации `redirect_uri` в OAuth flow.

## Настройка nginx

Добавьте следующие заголовки в конфигурацию nginx:

```nginx
proxy_set_header   Host               $host;
proxy_set_header   X-Real-IP          $remote_addr;
proxy_set_header   X-Forwarded-Proto  $scheme;
proxy_set_header   X-Forwarded-For    $proxy_add_x_forwarded_for;
```

### Пример полной конфигурации location:

```nginx
location / {
    proxy_pass http://backend:5000;
    proxy_http_version 1.1;
    proxy_set_header   Upgrade $http_upgrade;
    proxy_set_header   Connection keep-alive;
    proxy_set_header   Host $host;
    proxy_set_header   X-Real-IP $remote_addr;
    proxy_set_header   X-Forwarded-Proto $scheme;
    proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_cache_bypass $http_upgrade;
}
```

## Настройка ASP.NET Core

В вашем ASP.NET Core приложении добавьте поддержку forwarded headers:

```csharp
using Microsoft.AspNetCore.HttpOverrides;

// В Program.cs или Startup.cs
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.All,
    KnownNetworks =
    {
        new IPNetwork(IPAddress.Parse("172.16.0.0"), 16)
    }
});
```

### Важно: KnownNetworks

В `KnownNetworks` нужно указывать **доверенную сеть**, из которой будут приниматься эти заголовки:

- **172.16.0.0/16** - дефолтная приватная подсеть Docker (если nginx и приложение в разных контейнерах)
- **127.0.0.1** или **localhost** - если nginx и приложение на одной машине
- Или ваша конкретная подсеть, где находится nginx

**Без этого ASP.NET Core будет игнорировать forwarded headers и разрешать их только из localhost.**

## Результат

После настройки в `Challenge` должен генерироваться правильный `redirect_uri` с учетом того, что запрос пришел через HTTPS (nginx), а не напрямую по HTTP.

## Проверка

После настройки проверьте, что:

1. Заголовки правильно пробрасываются от nginx к приложению
2. `X-Forwarded-Proto` содержит `https`
3. `redirect_uri` в OAuth запросах использует HTTPS схему
4. Google OAuth корректно обрабатывает redirect_uri

## Дополнительные ресурсы

- [Microsoft: Configure ASP.NET Core to work with proxy servers and load balancers](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer)
- [Nginx: Using the Forwarded header](https://nginx.org/en/docs/http/ngx_http_realip_module.html)


