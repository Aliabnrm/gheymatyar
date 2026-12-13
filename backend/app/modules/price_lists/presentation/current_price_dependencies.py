from typing import Annotated

from fastapi import Depends

from app.api.dependencies import get_database_runtime
from app.infrastructure.database import DatabaseRuntime

from ..infrastructure.current_price_reader import SqlAlchemyCurrentPriceReader


def get_current_price_reader(
    database: Annotated[DatabaseRuntime, Depends(get_database_runtime)],
) -> SqlAlchemyCurrentPriceReader:
    return SqlAlchemyCurrentPriceReader(database.session_factory)
