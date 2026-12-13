from dataclasses import dataclass

from .normalization import normalize_persian_text, normalize_product_code, normalize_product_name


@dataclass(frozen=True, slots=True)
class CurrentPriceQuery:
    code: str
    name: str


def normalize_current_price_query(value: str) -> CurrentPriceQuery:
    text = normalize_persian_text(value)
    if not text:
        return CurrentPriceQuery(code="", name="")
    return CurrentPriceQuery(code=normalize_product_code(text), name=normalize_product_name(text))
