using Backend.Models;

namespace Backend.Dtos;

// Что сервер отдаёт клиенту о заявке (docs/api-contract.md, §3).
// Сущность WorkOrder хранится отдельно: DTO — это «формочка по сети», а не строка таблицы.
public record WorkOrderResponse(
    int Id,
    string Number,
    string Title,
    string Description,
    string Status,
    int EquipmentId,
    EquipmentShortResponse Equipment,
    int CreatedByUserId,
    UserShortResponse CreatedBy,
    int? AssigneeUserId,
    UserShortResponse? Assignee,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt)
{
    public static WorkOrderResponse From(WorkOrder w)
    {
        // Исполнитель берётся из навигации Assignee: сервис загружает её из таблицы users (Include).
        var assignee = w.Assignee;
        var equipment = w.Equipment!;
        return new WorkOrderResponse(
            w.Id, w.Number, w.Title, w.Description, w.Status, w.EquipmentId,
            new EquipmentShortResponse(equipment.Id, equipment.InventoryNumber, equipment.Name, equipment.Area!.Name),
            w.CreatedByUserId, new UserShortResponse(w.CreatedByUserId, w.CreatedBy!.FullName),
            w.AssigneeUserId,
            assignee is null ? null : new UserShortResponse(assignee.Id, assignee.FullName),
            w.CreatedAt, w.UpdatedAt);
    }
}

// ФИО исполнителя для списка — из таблицы users через JOIN, в заявке хранится только id (3НФ).
public record UserShortResponse(int Id, string FullName);

public record EquipmentShortResponse(int Id, string InventoryNumber, string Name, string AreaName);
