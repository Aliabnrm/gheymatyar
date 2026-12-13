"""Index literal substring search without changing immutable price snapshots."""

from collections.abc import Sequence

from alembic import op

revision: str = "20261213_0011"
down_revision: str | None = "20260921_0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # Deployment role must be permitted to provision this trusted PostgreSQL extension.
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")
    for name, column in (
        ("ix_price_list_items_code_trgm", "product_code_normalized"),
        ("ix_price_list_items_name_trgm", "product_name_normalized"),
    ):
        op.create_index(
            name,
            "price_list_items",
            [column],
            postgresql_using="gin",
            postgresql_ops={column: "gin_trgm_ops"},
        )


def downgrade() -> None:
    for name in (
        "ix_price_list_items_name_trgm",
        "ix_price_list_items_code_trgm",
    ):
        op.drop_index(name, table_name="price_list_items")
    # pg_trgm can be shared by other features: never drop it implicitly.
