using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class WorkOrderListIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "work_orders_status_idx",
                table: "work_orders");

            migrationBuilder.CreateIndex(
                name: "work_orders_status_created_at_idx",
                table: "work_orders",
                columns: new[] { "status", "created_at", "id" },
                descending: new[] { false, true, true });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "work_orders_status_created_at_idx",
                table: "work_orders");

            migrationBuilder.CreateIndex(
                name: "work_orders_status_idx",
                table: "work_orders",
                column: "status");
        }
    }
}
