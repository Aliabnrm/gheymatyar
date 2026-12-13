import { useSuppliersQuery } from "@/services/suppliers";
import { useCurrentPriceBrandsQuery } from "@/services/current-prices";
import { useFilterOptionSearch } from "../hooks/use-filter-option-search";
import { PagedFilterSelect } from "./paged-filter-select";

type ChoiceProps = { value: string; onChange: (value: string) => void };

export function CurrentPriceSupplierFilter(props: ChoiceProps) {
  const page = useFilterOptionSearch();
  const options = useSuppliersQuery({
    q: page.q,
    offset: page.offset,
    limit: 20,
    status: "active",
  });
  return (
    <PagedFilterSelect
      {...props}
      label="تأمین‌کننده"
      search={page.q}
      onSearch={page.setSearch}
      offset={page.offset}
      onOffset={page.setOffset}
      pending={options.isFetching}
      error={options.error}
      retry={() => void options.refetch()}
      total={options.data?.total ?? 0}
      options={
        options.isError
          ? []
          : (options.data?.items ?? []).map((supplier) => ({
              value: supplier.id,
              label: supplier.name,
            }))
      }
    />
  );
}

export function CurrentPriceBrandFilter({
  supplierId,
  ...props
}: ChoiceProps & { supplierId: string }) {
  const page = useFilterOptionSearch();
  const options = useCurrentPriceBrandsQuery(supplierId, page.q, page.offset);
  return (
    <PagedFilterSelect
      {...props}
      label="برند"
      search={page.q}
      onSearch={page.setSearch}
      offset={page.offset}
      onOffset={page.setOffset}
      pending={options.isFetching}
      error={options.error}
      retry={() => void options.refetch()}
      total={options.data?.total ?? 0}
      options={
        options.isError
          ? []
          : (options.data?.items ?? []).map((brand) => ({ value: brand, label: brand }))
      }
    />
  );
}
