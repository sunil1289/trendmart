import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Form } from "react-bootstrap";
import { useDebounced } from "../../hooks/useDebounced";
import { adminService } from "../../services/adminService";
import {
  PageHeader,
  Pager,
  TableSkeleton,
  EmptyState,
  ExportButton,
  Icon,
  downloadCsv,
} from "../../components/admin/common";
import { useFeedback } from "../../hooks/useFeedback";
import { apiErrorMessage, formatNPR, imageUrl } from "../../utils/utils";
import "../../css/adminProducts.css";

const TABS = [
  { value: "", label: "All" },
  { value: "active", label: "Visible" },
  { value: "inactive", label: "Hidden" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Out of stock" },
];

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useFeedback();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [page, setPage] = useState(1);
  const debounced = useDebounced(search);
  const params = {
    page,
    pageSize: 15,
    search: debounced || undefined,
    gender: gender || undefined,
    status: status || undefined,
  };

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "products", params],
    queryFn: () => adminService.listProducts(params),
    placeholderData: (previous) => previous,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["categories"] });
  };

  const run = async (action, okMessage) => {
    try {
      await action();
      showSuccess(okMessage);
      refresh();
    } catch (error) {
      showError(apiErrorMessage(error));
    }
  };

  const changeStock = (variant, value) => {
    const stock = Number(value);
    if (!Number.isInteger(stock) || stock < 0 || stock === variant.stock)
      return;
    run(() => adminService.updateStock(variant.id, stock), "Stock updated");
  };

  const remove = (product) => {
    if (
      !window.confirm(
        `Delete "${product.title}"? Past orders keep their own copy of the product details.`,
      )
    )
      return;
    run(() => adminService.deleteProduct(product.id), "Product deleted");
  };

  const filter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const pickTab = (value) => {
    setStatus(value);
    setPage(1);
  };

  const exportPage = () => {
    downloadCsv(
      "products.csv",
      [
        "ID",
        "Title",
        "Brand",
        "Section",
        "Subcategory",
        "Price",
        "Total stock",
        "Visible",
      ],
      data.items.map((p) => [
        p.id,
        p.title,
        p.brand || "",
        p.gender,
        p.subcategory,
        p.price,
        p.totalStock,
        p.isActive ? "Yes" : "No",
      ]),
    );
  };

  return (
    <>
      <PageHeader title="Products">
        <ExportButton
          onClick={exportPage}
          disabled={!data || data.items.length === 0}
        />
        <Link to="/admin/products/new" className="btn btn-dark admin-btn-icon">
          <Icon name="plus" size={16} /> Add product
        </Link>
      </PageHeader>

      <div className="admin-tabs" role="tablist" aria-label="Product status">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={status === tab.value}
            className={`admin-tab ${status === tab.value ? "active" : ""}`}
            onClick={() => pickTab(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="admin-filters two">
        <Form.Control
          placeholder="Search title, brand or id"
          value={search}
          onChange={filter(setSearch)}
          aria-label="Search products"
        />
        <Form.Select
          value={gender}
          onChange={filter(setGender)}
          aria-label="Section"
        >
          <option value="">Men & women</option>
          <option value="men">Men</option>
          <option value="women">Women</option>
        </Form.Select>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : (
        <div className="admin-card p-0">
          {data.items.length === 0 ? (
            <EmptyState icon="box" title="No products found">
              <Link to="/admin/products/new" className="btn btn-dark mt-2">
                Add product
              </Link>
            </EmptyState>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table admin-table-stack admin-products-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Visible</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((product, i) => (
                    <tr
                      key={product.id}
                      className={product.isActive ? "" : "is-muted"}
                      style={{ "--i": i }}
                    >
                      <td className="cell-main">
                        <div className="d-flex align-items-center gap-3">
                          {product.images[0] && (
                            <img
                              className="admin-thumb"
                              src={imageUrl(product.images[0])}
                              alt=""
                              loading="lazy"
                            />
                          )}
                          <div>
                            <Link to={`/admin/products/${product.id}/edit`}>
                              <strong>{product.title}</strong>
                            </Link>
                            <small>
                              #{product.id}
                              {product.brand ? ` · ${product.brand}` : ""}
                            </small>
                            {product.new && (
                              <span className="admin-tag">New</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td data-label="Category">
                        {product.gender === "men" ? "Men" : "Women"} ›{" "}
                        {product.subcategory}
                      </td>
                      <td data-label="Price">
                        <strong>{formatNPR(product.price)}</strong>
                      </td>
                      <td data-label="Stock" className="cell-block">
                        <details className="admin-stock">
                          <summary
                            className={
                              product.totalStock === 0
                                ? "zero"
                                : product.inventory.some((v) => v.stock <= 5)
                                  ? "low"
                                  : ""
                            }
                          >
                            {product.totalStock} in stock
                          </summary>
                          <div className="stock-grid">
                            {product.inventory.map((v) => (
                              <label
                                key={v.id}
                                className={
                                  v.stock === 0
                                    ? "zero"
                                    : v.stock <= 5
                                      ? "low"
                                      : ""
                                }
                              >
                                <span>
                                  {v.size}/{v.color}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  defaultValue={v.stock}
                                  key={`${v.id}-${v.stock}`}
                                  onBlur={(e) => changeStock(v, e.target.value)}
                                  onKeyDown={(e) =>
                                    e.key === "Enter" && e.currentTarget.blur()
                                  }
                                />
                              </label>
                            ))}
                          </div>
                        </details>
                      </td>
                      <td data-label="Visible">
                        <Form.Check
                          type="switch"
                          id={`active-${product.id}`}
                          checked={product.isActive}
                          aria-label="Visible in store"
                          onChange={(e) =>
                            run(
                              () =>
                                adminService.setProductActive(
                                  product.id,
                                  e.target.checked,
                                ),
                              e.target.checked
                                ? "Product is now available"
                                : "Product hidden from the store",
                            )
                          }
                        />
                      </td>
                      <td className="text-end text-nowrap cell-actions">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="btn btn-sm btn-outline-primary me-1"
                        >
                          Edit
                        </Link>
                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => remove(product)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {data && (
        <div className="mt-3">
          <Pager
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={setPage}
          />
        </div>
      )}
    </>
  );
}
