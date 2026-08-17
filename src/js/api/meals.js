const API_URL = "https://nutriplan-api.vercel.app/api";

export async function getAreas() {
  const res = await fetch(`${API_URL}/meals/areas`, {
    headers: { accept: "application/json" },
  });
  const data = await res.json();
  return data.results;
}

export async function getCategories() {
  const res = await fetch(`${API_URL}/meals/categories`, {
    headers: { accept: "application/json" },
  });
  const data = await res.json();
  return data.results;
}

export async function getMeals({ category = "", area = "", limit = 25 } = {}) {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (category) params.set("category", category);
  if (area) params.set("area", area);

  const path = category || area ? "meals/filter" : "meals/search";
  const res = await fetch(`${API_URL}/${path}?${params}`, {
    headers: { accept: "application/json" },
  });
  const data = await res.json();

  return {
    meals: data.results || [],
    total: data.pagination ? data.pagination.total : (data.results || []).length,
  };
}

export async function searchMeals(query, limit = 25) {
  const params = new URLSearchParams();
  params.set("q", query);
  params.set("limit", String(limit));

  const res = await fetch(`${API_URL}/meals/search?${params}`, {
    headers: { accept: "application/json" },
  });
  const data = await res.json();

  return {
    meals: data.results || [],
    total: data.pagination ? data.pagination.total : (data.results || []).length,
  };
}

export async function getMealById(id) {
  const res = await fetch(`${API_URL}/meals/${id}`, {
    headers: { accept: "application/json" },
  });
  const data = await res.json();
  return data.result;
}

export async function analyzeNutrition(recipeName, ingredients) {
  const res = await fetch(`${API_URL}/nutrition/analyze`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "x-api-key": "xRGnhxcXrKuX8hJpeeQE5Rac9b7dyQDpaMs5fWFL",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ recipeName, ingredients }),
  });
  const data = await res.json();
  return data.data;
}
