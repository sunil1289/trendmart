import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Form, Modal } from "react-bootstrap";
import { adminService } from "../../services/adminService";
import {
  PageHeader,
  Spinner,
  EmptyState,
  Icon,
} from "../../components/admin/common";
import { useFeedback } from "../../hooks/useFeedback";
import { apiErrorMessage, imageUrl } from "../../utils/utils";
import "../../css/adminCategories.css";
import { SECTIONS } from "../../config";

const sectionLabel = (key) =>
  SECTIONS.find((section) => section.key === key)?.label ?? key;

const blankSub = (categoryId) => ({
  categoryId,
  name: "",
  slug: "",
  imageUrl: "",
  sortOrder: 0,
  isActive: true,
});
const blankCat = {
  name: "",
  slug: "",
  gender: "men",
  description: "",
  sortOrder: 0,
  isActive: true,
};

const Field = ({ label, children }) => (
  <Form.Group className="mb-3">
    <Form.Label>{label}</Form.Label>
    {children}
  </Form.Group>
);

function FormModal({ title, form, onClose, onSave, children }) {
  return (
    <Modal
      show={Boolean(form)}
      onHide={onClose}
      centered
      dialogClassName="admin-modal"
    >
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{children}</Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="dark" onClick={onSave}>
          Save
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { showError, showSuccess } = useFeedback();
  const { data: categories, isLoading } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: adminService.listCategories,
  });
  const [subForm, setSubForm] = useState(null);
  const [catForm, setCatForm] = useState(null);
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("");
  const [closed, setClosed] = useState([]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    queryClient.invalidateQueries({ queryKey: ["categories"] });
  };

  const save = async (kind, form, close) => {
    try {
      const body = {
        ...form,
        slug: form.slug || undefined,
        sortOrder: Number(form.sortOrder) || 0,
      };
      if (kind === "sub") {
        body.categoryId = Number(body.categoryId);
        body.imageUrl = form.imageUrl || null;
        form.id
          ? await adminService.updateSubcategory(form.id, body)
          : await adminService.createSubcategory(body);
      } else {
        form.id
          ? await adminService.updateCategory(form.id, body)
          : await adminService.createCategory(body);
      }
      showSuccess("Saved");
      close(null);
      refresh();
    } catch (error) {
      showError(apiErrorMessage(error));
    }
  };

  const remove = async (kind, item) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      kind === "sub"
        ? await adminService.deleteSubcategory(item.id)
        : await adminService.deleteCategory(item.id);
      showSuccess("Deleted");
      refresh();
    } catch (error) {
      showError(apiErrorMessage(error));
    }
  };

  if (isLoading) return <Spinner />;

  const term = search.trim().toLowerCase();
  const shown = categories
    .filter((c) => !section || c.gender === section)
    .map((c) => ({
      category: c,
      subs:
        !term || c.name.toLowerCase().includes(term)
          ? c.subcategories
          : c.subcategories.filter((sub) =>
              sub.name.toLowerCase().includes(term),
            ),
    }))
    .filter(
      ({ category, subs }) =>
        !term || category.name.toLowerCase().includes(term) || subs.length > 0,
    );

  const toggle = (id) =>
    setClosed((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );

  return (
    <>
      <PageHeader title="Categories">
        <Button
          variant="dark"
          className="admin-btn-icon"
          onClick={() => setCatForm({ ...blankCat })}
        >
          <Icon name="plus" size={16} /> Add category
        </Button>
      </PageHeader>

      <div className="cat-toolbar">
        <Form.Control
          type="search"
          placeholder="Search categories"
          aria-label="Search categories"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Form.Select
          aria-label="Section"
          value={section}
          onChange={(e) => setSection(e.target.value)}
        >
          <option value="">All sections</option>
          {SECTIONS.map(({ key, label }) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Form.Select>
      </div>

      {shown.length === 0 && (
        <section className="admin-card">
          <EmptyState
            icon="layers"
            title={
              categories.length === 0 ? "No categories yet" : "Nothing found"
            }
          />
        </section>
      )}

      {shown.map(({ category, subs }) => {
        const open = Boolean(term) || !closed.includes(category.id);
        const products = category.subcategories.reduce(
          (sum, sub) => sum + (sub.productCount || 0),
          0,
        );
        return (
          <section key={category.id} className="admin-card cat-card">
            <div className="cat-head">
              <button
                type="button"
                className="cat-toggle"
                aria-expanded={open}
                onClick={() => toggle(category.id)}
              >
                <span className="cat-arrow" aria-hidden="true">
                  ›
                </span>
                <span>
                  <strong>{category.name}</strong>
                  <small>
                    {sectionLabel(category.gender)} ·{" "}
                    {category.subcategories.length} subcategories · {products}{" "}
                    {products === 1 ? "product" : "products"}
                  </small>
                </span>
                {!category.isActive && (
                  <span className="cat-hidden">Hidden</span>
                )}
              </button>
              <div className="cat-actions">
                <Button
                  size="sm"
                  variant="dark"
                  onClick={() => setSubForm(blankSub(category.id))}
                >
                  Add subcategory
                </Button>
                <Button
                  size="sm"
                  variant="outline-secondary"
                  onClick={() =>
                    setCatForm({
                      ...category,
                      description: category.description || "",
                    })
                  }
                >
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline-danger"
                  onClick={() => remove("cat", category)}
                >
                  Delete
                </Button>
              </div>
            </div>

            {open && (
              <ul className="cat-list">
                {subs.map((sub) => (
                  <li key={sub.id}>
                    <span className="cat-thumb">
                      {sub.imageUrl ? (
                        <img
                          src={imageUrl(sub.imageUrl)}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        sub.name.charAt(0)
                      )}
                    </span>
                    <span className="cat-name">
                      <strong>{sub.name}</strong>
                      <small>
                        {sub.productCount}{" "}
                        {sub.productCount === 1 ? "product" : "products"}
                      </small>
                    </span>
                    {!sub.isActive && (
                      <span className="cat-hidden">Hidden</span>
                    )}
                    <div className="cat-actions">
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() =>
                          setSubForm({ ...sub, imageUrl: sub.imageUrl || "" })
                        }
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => remove("sub", sub)}
                      >
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
                {subs.length === 0 && (
                  <li className="text-muted">No subcategories yet</li>
                )}
              </ul>
            )}
          </section>
        );
      })}

      <FormModal
        title={subForm?.id ? "Edit subcategory" : "New subcategory"}
        form={subForm}
        onClose={() => setSubForm(null)}
        onSave={() => save("sub", subForm, setSubForm)}
      >
        {subForm && (
          <>
            <Field label="Category">
              <Form.Select
                value={subForm.categoryId}
                onChange={(e) =>
                  setSubForm({ ...subForm, categoryId: e.target.value })
                }
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({sectionLabel(c.gender)})
                  </option>
                ))}
              </Form.Select>
            </Field>
            <Field label="Name">
              <Form.Control
                value={subForm.name}
                onChange={(e) =>
                  setSubForm({ ...subForm, name: e.target.value })
                }
              />
            </Field>
            <Field label="Web address (optional)">
              <Form.Control
                value={subForm.slug}
                placeholder="Created from the name"
                onChange={(e) =>
                  setSubForm({ ...subForm, slug: e.target.value })
                }
              />
            </Field>
            <Field label="Image link (optional)">
              <Form.Control
                value={subForm.imageUrl}
                placeholder="Uses a product photo"
                onChange={(e) =>
                  setSubForm({ ...subForm, imageUrl: e.target.value })
                }
              />
            </Field>
            <Field label="Position">
              <Form.Control
                type="number"
                value={subForm.sortOrder}
                onChange={(e) =>
                  setSubForm({ ...subForm, sortOrder: e.target.value })
                }
              />
            </Field>
            <Form.Check
              type="switch"
              label="Visible in store"
              checked={subForm.isActive}
              onChange={(e) =>
                setSubForm({ ...subForm, isActive: e.target.checked })
              }
            />
          </>
        )}
      </FormModal>

      <FormModal
        title={catForm?.id ? "Edit category" : "New category"}
        form={catForm}
        onClose={() => setCatForm(null)}
        onSave={() => save("cat", catForm, setCatForm)}
      >
        {catForm && (
          <>
            <Field label="Name">
              <Form.Control
                value={catForm.name}
                onChange={(e) =>
                  setCatForm({ ...catForm, name: e.target.value })
                }
              />
            </Field>
            <Field label="Section">
              <Form.Select
                value={catForm.gender}
                onChange={(e) =>
                  setCatForm({ ...catForm, gender: e.target.value })
                }
              >
                {SECTIONS.map(({ key, label }) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Form.Select>
            </Field>
            <Field label="Web address (optional)">
              <Form.Control
                value={catForm.slug}
                onChange={(e) =>
                  setCatForm({ ...catForm, slug: e.target.value })
                }
              />
            </Field>
            <Field label="Description">
              <Form.Control
                value={catForm.description}
                onChange={(e) =>
                  setCatForm({ ...catForm, description: e.target.value })
                }
              />
            </Field>
            <Field label="Position">
              <Form.Control
                type="number"
                value={catForm.sortOrder}
                onChange={(e) =>
                  setCatForm({ ...catForm, sortOrder: e.target.value })
                }
              />
            </Field>
            <Form.Check
              type="switch"
              label="Visible in store"
              checked={catForm.isActive}
              onChange={(e) =>
                setCatForm({ ...catForm, isActive: e.target.checked })
              }
            />
          </>
        )}
      </FormModal>
    </>
  );
}