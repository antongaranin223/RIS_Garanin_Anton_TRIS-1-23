using Backend.Dtos;
using Backend.Models;

namespace Backend.Services;

public record WorkOrderFilter(string? Status, int? EquipmentId, int? AssigneeId);

// Правила работы с заявками на ремонт. Контроллер знает только этот интерфейс.
public interface IWorkOrderService
{
    Task<IReadOnlyList<WorkOrder>> GetAllAsync(WorkOrderFilter filter, CancellationToken ct = default);

    Task<ServiceResult<WorkOrder>> GetByIdAsync(int id, CancellationToken ct = default);

    // currentUserId — кто выполняет действие: id из проверенного JWT (утверждение sub), не из тела и не из адреса.
    // simulateFailure — учебный сбой (только Development).
    Task<ServiceResult<WorkOrder>> CreateAsync(CreateWorkOrderRequest request, int currentUserId, bool simulateFailure, CancellationToken ct = default);

    Task<ServiceResult<WorkOrder>> AssignAsync(int id, int assigneeUserId, int currentUserId, CancellationToken ct = default);

    Task<ServiceResult<WorkOrder>> ChangeStatusAsync(int id, string newStatus, int currentUserId, CancellationToken ct = default);
}
