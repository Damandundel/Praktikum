# Praktikum

**Система за управление на ученически стажове и практическо обучение** – дипломен проект
(ЧПГДН „СофтУни Будител“, специалност „Приложно програмиране“).

Уеб системата ще обхваща целия процес: от кандидатстването за стажантска позиция до
отчитането и оценяването на изпълнените дейности.

## Състояние на проекта

- **Етап 1:** основата на решението (модели и таблици, DbContext, миграции, начални данни), въведение и проучване.
- **Етап 2:** работеща основа на клиентската и сървърната част: вход и роли, защита на страниците, преглед и управление на позиции, страници за грешки, редакционен дизайн с анимации, интерфейс на български, английски и немски, настройки за достъпност, тестове; втора глава, use case диаграма, wireframes, структура с DTO и визия за развитие.
- Следващите функции (кандидатстване, дневник, задания, оценяване, чат) се добавят в Етап 3. Планът е в [Praktikum/Documentation/README.md](Praktikum/Documentation/README.md).

## Роли

| Роля | Какво прави |
|------|-------------|
| Администратор | Управлява потребители, роли, периоди и системни настройки |
| Координатор (учител) | Периоди, организации, критерии, одобрява кандидатури, назначава наставник и график, справки |
| Работодател | Профил на организацията и публикуване на позиции |
| Наставник | Потвърждава записите в дневника, оценява по критерии |
| Ученик | Разглежда позиции, кандидатства, води дневник, вижда график и оценки |

## Технологии

C# / ASP.NET Core MVC (.NET 8) · Entity Framework Core (Code First) · MS SQL Server ·
ASP.NET Core Identity (cookie автентикация) · HTML5 / CSS3 / JavaScript ·
xUnit, coverlet, ReportGenerator · GitHub Actions

## Архитектура

```
Praktikum.sln
├── Praktikum/
│   ├── src/
│   │   ├── Praktikum.Web/          # MVC: Controllers, Views, wwwroot
│   │   ├── Praktikum.Services/     # Бизнес логика
│   │   ├── Praktikum.Data/         # DbContext, конфигурации, миграции, seeding, хранилища
│   │   ├── Praktikum.Data.Models/  # Entities и enum-и
│   │   └── Praktikum.Common/       # Константи и общи класове
│   └── Documentation/              # Документация
└── .github/workflows/ci.yml        # CI
```

Поток на заявката: `Controller → Service → Repository → DbContext`.
Зависимости между проектите: `Web → Services → Data → Data.Models`, а `Common` се ползва от всички слоеве.

## Връзки

- Хранилище: https://github.com/Damandundel/Praktikum
- Документация: [Praktikum/Documentation](Praktikum/Documentation/README.md)
- Отчет за Етап 2 (реализирано и оставащо): [etap-2-otchet.md](Praktikum/Documentation/etap-2-otchet.md)

## Локално стартиране

Изисквания: [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) и Docker.

```bash
# 1. SQL Server в Docker (паролата е само за локална разработка)
docker run -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD="<вашата-парола>" -p 1450:1433 --name praktikum-sql -d mcr.microsoft.com/mssql/server:2022-latest

# 2. Connection string се пази в User Secrets, никога в хранилището
dotnet user-secrets init --project Praktikum/src/Praktikum.Web
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,1450;Database=Praktikum;User Id=sa;Password=<вашата-парола>;TrustServerCertificate=True" --project Praktikum/src/Praktikum.Web

# 3. Стартиране (миграциите и началните данни се прилагат автоматично)
dotnet run --project Praktikum/src/Praktikum.Web
```

## Демо акаунти

Паролата на всички демо акаунти е `Demo#2027pass`. Тя е публична, само за демо и не е свързана с реални акаунти.

| Роля | Имейл |
|------|-------|
| Администратор | admin@praktikum.demo |
| Координатор | coordinator@praktikum.demo |
| Работодател | employer@praktikum.demo |
| Наставник | mentor@praktikum.demo |
| Ученик | student@praktikum.demo |

Основният начин на работа за демонстрация: работодателят създава позиция в „Моите позиции“, а ученикът я намира в „Позиции“ и отваря детайлите ѝ.

## Тестове

```bash
dotnet test   # 15 unit + 48 интеграционни теста, без Docker и SQL Server
```

## CI

Работният процес `.github/workflows/ci.yml` изгражда решението и изпълнява тестовете при всеки
push и pull request към основния клон, а може да се стартира и ръчно.

## Сигурност на конфигурацията

В хранилището няма пароли, ключове и connection strings. За разработка се ползват
User Secrets, а за продукция – променливи на средата на хостинга.
