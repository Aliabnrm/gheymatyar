import pytest

from app.modules.price_lists.domain.current_price_search import normalize_current_price_query


@pytest.mark.parametrize("query", ["۰۰۰۱", "٠٠٠١", "0001"])  # noqa: RUF001 -- normalization fixture
def test_search_preserves_leading_zeroes(query: str) -> None:
    normalized = normalize_current_price_query(query)
    assert normalized.code == "0001"
    assert normalized.name == "0001"


def test_search_reuses_canonical_normalization_and_allows_empty_input() -> None:
    assert normalize_current_price_query("  ").code == ""
    query = normalize_current_price_query("  كابل  يک ۱۲  Cat-6 ")
    assert query.code == "کابلیک12CAT-6"  # noqa: RUF001 -- Persian code normalization
    assert query.name == "کابل یک 12 cat-6"


def test_search_keeps_literal_like_characters() -> None:
    query = "X%_" + chr(92)
    assert normalize_current_price_query(query).code == query
