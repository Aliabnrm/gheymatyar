from dataclasses import dataclass
from datetime import datetime
from typing import Literal
from uuid import UUID

WorkspaceFilter = Literal["all", "queue", "approved", "rejected", "failed", "draft"]


@dataclass(frozen=True)
class WorkspaceRecord:
    supplier_id: UUID
    supplier_name: str
    import_id: UUID
    filename: str
    imported_at: datetime
    row_count: int
    import_status: str
    version_id: UUID | None
    review_status: str | None


@dataclass(frozen=True)
class WorkspacePage:
    items: list[WorkspaceRecord]
    total: int


@dataclass(frozen=True)
class WorkspaceOverview:
    active_suppliers: int
    total_imports: int
    pending_versions: int
    approved_versions: int
    queue: list[WorkspaceRecord]
    recent: list[WorkspaceRecord]
