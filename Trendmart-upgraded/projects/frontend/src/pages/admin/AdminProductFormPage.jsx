
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Form } from "react-bootstrap";
import { adminService } from "../../services/adminService";
import { PageHeader, Spinner } from "../../components/admin/common";
import { useFeedback } from "../../hooks/useFeedback";
import { apiErrorMessage, imageUrl } from "../../utils/utils";
import "../../css/adminProducts.css";
import { SECTIONS } from "../../config";

const sectionLabel = (key) =>
  SECTIONS.find((section) => section.key === key)?.label ?? key;

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const EMPTY = {
  title: "",
  description: "",
  brand: "Trendmart",
  material: "",
  price: "",
  categoryId: "",
  subcategoryId: "",
  isNew: false,
  isActive: true,
  images: [],
  variants: [],
};

export default function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useFeedback();
  const fileInput = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [imageLink, setImageLink] = useState("");
  const [quickColor, setQuickColor] = useState("black");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const { data: categories = [], isLoading: loadingCategories } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: adminService.listCategories,
  });
  const { data: product, isLoading: loadingProduct } = useQuery({
    queryKey: ["admin", "product", id],
    queryFn: () => adminService.getProduct(id),
    enabled: isEdit,
    retry: false,
  });

  useEffect(() => {
    if (product) {
      setForm({
        title: product.title,
        description: product.description || "",
        brand: product.brand || "",
        material: product.material || "",
        price: String(product.price),
        categoryId: String(product.categoryId),
        subcategoryId: String(product.subcategoryId),
        isNew: product.new,
        isActive: product.isActive,
        images: product.images,
        variants: product.inventory.map((v) => ({
          size: v.size,
          color: v.color,
          stock: v.stock,
        })),
      });
    }
  }, [product]);

  const subcategories = useMemo(
    () =>
      categories.find((c) => String(c.id) === String(form.categoryId))
        ?.subcategories || [],
    [categories, form.categoryId],
  );

  const set = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));

  const setVariant = (index, name, value) =>
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) =>
        i === index ? { ...v, [name]: value } : v,
      ),
    }));

  const addVariant = (size = "", color = quickColor) => {
    setForm((prev) => {
      const key = (v) => `${v.size.toLowerCase()}|${v.color.toLowerCase()}`;
      if (size && prev.variants.some((v) => key(v) === key({ size, color })))
        return prev;
      return {
        ...prev,
        variants: [...prev.variants, { size, color, stock: 0 }],
      };
    });
  };

  const uploadFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const urls = await adminService.uploadImages(files);
      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
    } catch (error) {
      showError(apiErrorMessage(error, "Upload failed"));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const addImageLink = () => {
    const url = imageLink.trim();
    if (!/^https?:\/\//i.test(url)) {
      showError("Enter a full image URL starting with http:// or https://");
      return;
    }
    set("images", [...form.images, url]);
    setImageLink("");
  };

  const moveImage = (index, delta) => {
    const next = [...form.images];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    set("images", next);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.subcategoryId) {
      showError("Select a category and subcategory");
      return;
    }
    if (form.variants.length === 0) {
      showError("Add at least one size / color variant");
      return;
    }
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      brand: form.brand.trim() || null,
      material: form.material.trim() || null,
      price: Number(form.price),
      subcategoryId: Number(form.subcategoryId),
      isNew: form.isNew,
      isActive: form.isActive,
      images: form.images,
      variants: form.variants.map((v) => ({
        size: v.size.trim(),
        color: v.color.trim(),
        stock: Number(v.stock),
      })),
    };
    setSaving(true);
    try {
      if (isEdit) await adminService.updateProduct(id, payload);
      else await adminService.createProduct(payload);
      showSuccess(isEdit ? "Product updated" : "Product created");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["productStock"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      navigate("/admin/products");
    } catch (error) {
      showError(apiErrorMessage(error, "Could not save the product"));
    } finally {
      setSaving(false);
    }
  };

  if (loadingCategories || (isEdit && loadingProduct)) return <Spinner />;
  if (isEdit && !product)
    return (
      <div className="alert alert-danger">
        Product not found. <Link to="/admin/products">Back</Link>
      </div>
    );

  return (
    <>
      <PageHeader title={isEdit ? "Edit product" : "Add product"}>
        <Link to="/admin/products" className="btn btn-outline-secondary">
          Cancel
        </Link>
      </PageHeader>

      <Form onSubmit={submit}>
        <div className="admin-form-grid">
          <div className="admin-col">
            <section className="admin-card">
              <h2>Details</h2>
              <div className="row g-3">
                <div className="col-12">
                  <Form.Label>Product name *</Form.Label>
                  <Form.Control
                    value={form.title}
                    onChange={(e) => set("title", e.target.value)}
                    required
                    minLength={2}
                    maxLength={200}
                  />
                </div>
                <div className="col-12">
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    value={form.description}
                    onChange={(e) => set("description", e.target.value)}
                    maxLength={5000}
                  />
                </div>
                <div className="col-md-6">
                  <Form.Label>Category *</Form.Label>
                  <Form.Select
                    value={form.categoryId}
                    required
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        categoryId: e.target.value,
                        subcategoryId: "",
                      }))
                    }
                  >
                    <option value="">Select a category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({sectionLabel(c.gender)})
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <div className="col-md-6">
                  <Form.Label>Subcategory *</Form.Label>
                  <Form.Select
                    value={form.subcategoryId}
                    required
                    disabled={!form.categoryId}
                    onChange={(e) => set("subcategoryId", e.target.value)}
                  >
                    <option value="">Select a subcategory</option>
                    {subcategories.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <div className="col-md-4">
                  <Form.Label>Price (NPR) *</Form.Label>
                  <div className="input-group">
                    <span className="input-group-text">Rs.</span>
                    <Form.Control
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => set("price", e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="col-md-4">
                  <Form.Label>Brand</Form.Label>
                  <Form.Control
                    value={form.brand}
                    onChange={(e) => set("brand", e.target.value)}
                    maxLength={100}
                  />
                </div>
                <div className="col-md-4">
                  <Form.Label>Material</Form.Label>
                  <Form.Control
                    value={form.material}
                    onChange={(e) => set("material", e.target.value)}
                    maxLength={100}
                  />
                </div>
              </div>
            </section>

            <section className="admin-card">
              <h2>Images</h2>
              <div className="admin-images">
                {form.images.map((url, index) => (
                  <div key={`${url}-${index}`} className="admin-image">
                    <img src={imageUrl(url)} alt="" />
                    <div className="admin-image-actions">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0}
                        aria-label="Move left"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === form.images.length - 1}
                        aria-label="Move right"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          set(
                            "images",
                            form.images.filter((_, i) => i !== index),
                          )
                        }
                        aria-label="Remove"
                      >
                        ✕
                      </button>
                    </div>
                    {index === 0 && (
                      <span className="admin-image-main">Main</span>
                    )}
                  </div>
                ))}
              </div>
              <div className="admin-form-row">
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  hidden
                  onChange={uploadFiles}
                />
                <Button
                  type="button"
                  variant="outline-dark"
                  disabled={uploading}
                  onClick={() => fileInput.current?.click()}
                >
                  {uploading ? "Uploading..." : "Upload images"}
                </Button>
                <span className="text-muted">or</span>
                <Form.Control
                  style={{ maxWidth: 360 }}
                  placeholder="https://… image URL"
                  value={imageLink}
                  onChange={(e) => setImageLink(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline-secondary"
                  onClick={addImageLink}
                >
                  Add URL
                </Button>
              </div>
            </section>

            <section className="admin-card">
              <h2>Stock *</h2>
              <div className="admin-form-row mb-3">
                <Form.Control
                  style={{ maxWidth: 160 }}
                  value={quickColor}
                  onChange={(e) => setQuickColor(e.target.value)}
                  placeholder="color (e.g. black)"
                  aria-label="Color for quick add"
                />
                {SIZES.map((size) => (
                  <Button
                    key={size}
                    type="button"
                    size="sm"
                    variant="outline-dark"
                    onClick={() => addVariant(size)}
                  >
                    + {size}
                  </Button>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={() => addVariant("", quickColor)}
                >
                  + Custom size
                </Button>
              </div>
              {form.variants.length === 0 && (
                <p className="text-muted">Pick a size to add stock.</p>
              )}
              {form.variants.length > 0 && (
                <div className="admin-table-wrap">
                  <table className="admin-table compact">
                    <thead>
                      <tr>
                        <th>Size</th>
                        <th>Color</th>
                        <th style={{ width: 140 }}>Stock</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.variants.map((v, index) => (
                        <tr key={index}>
                          <td>
                            <Form.Control
                              size="sm"
                              value={v.size}
                              maxLength={20}
                              required
                              onChange={(e) =>
                                setVariant(index, "size", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <Form.Control
                              size="sm"
                              value={v.color}
                              maxLength={30}
                              required
                              onChange={(e) =>
                                setVariant(index, "color", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <Form.Control
                              size="sm"
                              type="number"
                              min="0"
                              step="1"
                              value={v.stock}
                              required
                              onChange={(e) =>
                                setVariant(index, "stock", e.target.value)
                              }
                            />
                          </td>
                          <td className="text-end">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-danger"
                              onClick={() =>
                                set(
                                  "variants",
                                  form.variants.filter((_, i) => i !== index),
                                )
                              }
                            >
                              Remove
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <small className="text-muted d-block mt-2">
                Use color names like black, navy or red.
              </small>
            </section>
          </div>

          <div className="admin-col">
            <section className="admin-card">
              <h2>Visibility</h2>
              <div className="d-flex flex-column gap-3">
                <Form.Check
                  type="switch"
                  id="isActive"
                  label="Visible in store"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />
                <Form.Check
                  type="switch"
                  id="isNew"
                  label="New arrival"
                  checked={form.isNew}
                  onChange={(e) => set("isNew", e.target.checked)}
                />
              </div>
            </section>
          </div>
        </div>

        <div className="admin-savebar admin-savebar-end">
          <div className="d-flex gap-2">
            <Link to="/admin/products" className="btn btn-outline-secondary">
              Cancel
            </Link>
            <Button type="submit" variant="dark" disabled={saving}>
              {saving
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Create product"}
            </Button>
          </div>
        </div>
      </Form>
    </>
  );
}