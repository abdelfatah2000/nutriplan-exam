const API_URL = "https://nutriplan-api.vercel.app/api";

export async function getProductCategories() {
  const res = await fetch(`${API_URL}/products/categories?page=1&limit=10`, {
    headers: { accept: "application/json" },
  });
  const data = await res.json();
  return (data.results || []).sort((a, b) => a.name.localeCompare(b.name));
}

export async function searchProducts(query, { page = 1, limit = 24 } = {}) {
  const params = new URLSearchParams();
  params.set("q", query);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(`${API_URL}/products/search?${params}`, {
    headers: { accept: "application/json" },
  });
  const data = await res.json();

  return {
    products: data.results || [],
    total: data.pagination ? data.pagination.total : (data.results || []).length,
  };
}

export async function getProductsByCategory(category, { page = 1, limit = 24 } = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));

  const res = await fetch(
    `${API_URL}/products/category/${encodeURIComponent(category)}?${params}`,
    { headers: { accept: "application/json" } }
  );
  const data = await res.json();

  return {
    products: data.results || [],
    total: data.pagination ? data.pagination.total : (data.results || []).length,
  };
}

export async function getProductByBarcode(barcode) {
  const res = await fetch(
    `${API_URL}/products/barcode/${encodeURIComponent(barcode)}`,
    { headers: { accept: "application/json" } }
  );
  const data = await res.json();
  return data.result || null;
}
