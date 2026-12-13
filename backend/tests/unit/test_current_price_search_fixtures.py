from pathlib import Path

from app.modules.price_lists.infrastructure.xlsx_extractor import XlsxPriceListExtractor


def test_supplier_b_workbook_preserves_code_and_integer_rial_price(repository_root: Path) -> None:
    path = repository_root / "fixtures/demo/current-approved-price-search/supplier-b-v1.xlsx"
    items = XlsxPriceListExtractor().extract(path.read_bytes(), filename=path.name)
    assert len(items) == 1
    assert items[0].product_code_raw == "0001"
    assert items[0].product_code_normalized == "0001"
    assert items[0].price_irr == 170000
    assert items[0].pack_size == 100
    assert items[0].unit == "بسته"
    assert items[0].availability.value == "limited"
