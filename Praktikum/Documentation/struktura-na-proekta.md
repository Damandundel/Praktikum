# Структура на проекта и DTO

Този документ обяснява как е подредено решението и как данните пътуват от базата до екрана. Целта е всяка част да може да се обясни с едно изречение.

## 1. Решението накратко

```
Praktikum.sln
└── Praktikum/
    ├── src/
    │   ├── Praktikum.Web/          Контролери, изгледи (Razor), ViewModels - показва и приема данни
    │   ├── Praktikum.Services/     Бизнес логика - по една папка за всяка функция
    │   ├── Praktikum.Data/         DbContext, миграции, repositories, начални данни
    │   ├── Praktikum.Data.Models/  Entities (таблиците) и enum-и
    │   └── Praktikum.Common/       Общи константи и Result
    ├── tests/
    │   ├── Praktikum.Services.Tests/        Unit тестове на бизнес логиката
    │   └── Praktikum.Web.IntegrationTests/  Тестове на цялото приложение
    └── Documentation/              Документация
```

Потокът на заявката е `Controller → Service → Repository → DbContext`. Всеки слой знае само за слоя под себе си.

## 2. Четири вида класове (едно правило за имената)

| Вид | Къде е | Име | За какво служи |
|-----|--------|-----|----------------|
| **Entity** | `Praktikum.Data.Models` | `InternshipPosition` | Ред в таблица. Не излиза извън услугите и базата |
| **DTO** (изход) | `Praktikum.Services/<Функция>/Dtos` | `PositionListItemDto` | Данни от услугата към екрана: само нужните полета |
| **Input DTO** (вход) | `Praktikum.Services/<Функция>/Dtos` | `PositionInputDto` | Данни от формата към услугата |
| **ViewModel** | `Praktikum.Web/ViewModels/<Функция>` | `PositionFormViewModel` | Данни за конкретен екран и валидациите на формата |

**DTO** (Data Transfer Object) е обикновен клас само с данни, без логика, който пренася информация между слоевете.

Правило за имената: DTO-тата завършват на `Dto`. Входът е `…InputDto`, а филтрите са `…FilterDto`.

### Защо не се подават Entity директно към екрана

- **Само нужното:** екранът вижда само полетата, които показва (без вътрешни Id, пароли, връзки между таблици).
- **Сигурност:** формата не може да запише поле, което не е предвидено (защита от over-posting), защото приема `InputDto`, а не Entity.
- **Независимост:** промяна в таблицата не чупи екраните; променя се само картата в услугата.
- **Производителност:** заявката взема само нужните колони (`Select` директно към DTO).

## 3. Пътят на данните: пример с позициите

```mermaid
flowchart LR
    subgraph Чете["Показване на списък"]
        direction LR
        DB1[("Таблица<br/>InternshipPositions")] -->|"Select"| S1["PositionService<br/>GetOpenAsync"]
        S1 -->|"PositionListItemDto"| C1["PositionsController"]
        C1 -->|"PositionIndexViewModel"| V1["Views/Positions/Index"]
    end
    subgraph Пише["Създаване на позиция"]
        direction LR
        V2["Views/EmployerPositions/Form"] -->|"PositionFormViewModel"| C2["EmployerPositionsController"]
        C2 -->|"ToInput() → PositionInputDto"| S2["PositionService<br/>CreateAsync"]
        S2 -->|"нов InternshipPosition"| DB2[("Таблица<br/>InternshipPositions")]
    end
```

1. **Четене:** `PositionService.GetOpenAsync` взема данните с една заявка и ги проектира направо в `PositionListItemDto`. Контролерът ги слага в `PositionIndexViewModel`, а изгледът ги показва.
2. **Запис:** формата попълва `PositionFormViewModel` (с валидациите). Контролерът го превръща с `ToInput()` в `PositionInputDto` и вика `CreateAsync`. Услугата проверява правилата и създава Entity.
3. **Грешка:** услугата не хвърля изключение за нарушено правило, а връща `Result` със съобщение на български. Контролерът го показва на потребителя (вж. [проектиране и реализация](proektirane-i-realizaciya.md)).

## 4. Папка на функция в `Praktikum.Services`

Всяка функция има своя папка с една и съща подредба:

```
Positions/
├── IPositionService.cs      какво може да прави функцията (договорът)
├── PositionService.cs       как го прави (бизнес правилата)
└── Dtos/
    ├── PositionListItemDto.cs
    ├── PositionDetailsDto.cs
    └── PositionInputDto.cs
```

Правила:

- **Един клас във файл**, а името на файла е името на класа.
- **Пространството от имена съвпада с папката:** `Praktikum.Services.Positions` и `Praktikum.Services.Positions.Dtos`.
- Една папка е равна на една функция, а нова функция е нова папка.

### Функции и DTO

В Етап 2 е реализирана функцията `Positions`; останалите папки се добавят в Етап 3 (Етап 4 за справките) по същото правило.

| Папка | Услуга | DTO | Етап |
|-------|--------|-----|:----:|
| `Positions` | `PositionService` | `PositionListItemDto`, `PositionDetailsDto`, `PositionInputDto` | 2 |
| `Applications` | `ApplicationService` | `ApplicationListItemDto` | 3 |
| `Placements` | `PlacementService` | `PlacementListItemDto`, `PlacementDetailsDto`, `ScheduleSlotItemDto`, `ScheduleSlotInputDto`, `MentorOptionDto`, `AssignPlacementInfoDto`, `AssignPlacementInputDto` | 3 |
| `Diary` | `DiaryService` | `DiaryPageDto`, `DiaryEntryItemDto`, `DiaryEntryInputDto`, `DiarySummaryDto`, `DiaryPlacementProgressDto` | 3 |
| `Evaluations` | `EvaluationService` | `EvaluationFormDto`, `EvaluationFormItemDto`, `EvaluationScoreInputDto`, `EvaluationResultDto`, `EvaluationResultItemDto`, `EvaluationListItemDto` (и `Grading/` със Strategy за оценка) | 3 |
| `Criteria` | `CriterionService` | `CriterionItemDto`, `CriterionInputDto` | 3 |
| `Assignments` | `AssignmentService` | `AssignmentListItemDto`, `AssignmentDetailsDto`, `SubmissionItemDto`, `CreateAssignmentInputDto`, `SubmitWorkInputDto`, `FileDownloadDto`, `MentorPlacementOptionDto` (и `IFileStorage`, `LatePolicy`) | 3 |
| `Hiring` | `HiringService` | `CompletionInfoDto`, `CompletePlacementInputDto` | 3 |
| `Messaging` | `MessagingService` | `ConversationItemDto`, `ConversationViewDto`, `MessageItemDto` | 3 |
| `Network` | `NetworkService` | `PersonItemDto`, `NetworkOverviewDto` | 3 |
| `Profiles` | `ProfileService` | `ProfileViewDto`, `ProfileInputDto`, `ProfileEntryItemDto`, `ProfileEntryInputDto`, `CompletedInternshipItemDto` | 3 |
| `Notifications` | `NotificationService` | `NotificationItemDto` | 3 |
| `Periods` | `PeriodService` | `PeriodItemDto`, `PeriodInputDto`, `PeriodOptionDto` | 2 (само `PeriodOptionDto`), останалото 3 |
| `Organizations` | `OrganizationService` | `OrganizationItemDto`, `OrganizationInputDto`, `OrganizationOptionDto` | 3 |
| `Reports` | `ReportService` | `ReportFilterDto`, `ReportFilterOptionsDto`, `ReportRowDto`, `ReportSummaryDto`, `PlacementReportDto` (и `ReportCsv` за експорт) | 4 |
| `Shared` | – | общи помощници (`UserRoles`) | 3 |

## 5. Как се добавя нова функция

1. Нова папка `Praktikum.Services/<Функция>` с `I<Функция>Service`, `<Функция>Service` и подпапка `Dtos`.
2. DTO за изхода (`…Dto`) и за входа (`…InputDto`), по един файл.
3. Правилата в услугата; при нарушено правило се връща `Result.Fail("съобщение")`.
4. Регистрация на услугата в `Program.cs` (Dependency Injection).
5. Контролер и `ViewModels/<Функция>` в уеб проекта; изгледът ползва ViewModel или DTO.
6. Unit тестове за услугата и интеграционен тест за страницата.

## 6. Как се обяснява накратко

> „Екранът (Web) говори само с услугите, а услугите – само с базата. Между тях пътуват DTO, а не таблици: така екранът вижда само нужното, формата не може да записва чужди полета и промяната в базата не чупи интерфейса. Всяка функция е в собствена папка: договор, реализация и данни.“
