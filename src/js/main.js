import {
  getAreas,
  getCategories,
  getMeals,
  searchMeals,
  getMealById,
  analyzeNutrition,
} from "./api/meals.js";
import {
  getProductCategories,
  searchProducts,
  getProductsByCategory,
  getProductByBarcode,
} from "./api/products.js";

const views = {
  meals: {
    id: "meals-view",
    title: "Meals & Recipes",
    subtitle: "Discover delicious and nutritious recipes tailored for you",
  },
  "meal-details": {
    id: "meal-details",
    title: "Recipe Details",
    subtitle: "Ingredients, instructions, and nutrition",
  },
  products: {
    id: "products-section",
    title: "Product Scanner",
    subtitle: "Search packaged foods and scan barcodes",
  },
  foodlog: {
    id: "foodlog-section",
    title: "Food Log",
    subtitle: "Track and monitor your daily nutrition intake",
  },
};

function showView(name) {
  const view = views[name];
  if (!view) return;

  document.querySelectorAll(".app-view").forEach((section) => {
    section.classList.add("hidden");
  });

  document.getElementById(view.id).classList.remove("hidden");
  document.getElementById("page-title").textContent = view.title;
  document.getElementById("page-subtitle").textContent = view.subtitle;

  let activeNav = name;
  if (name === "meal-details") {
    activeNav = "meals";
  }

  document.querySelectorAll(".nav-link").forEach((link) => {
    const span = link.querySelector("span");
    if (!span) return;

    if (link.dataset.view === activeNav) {
      link.classList.add("bg-emerald-50", "text-emerald-700");
      link.classList.remove("text-gray-600", "hover:bg-gray-50");
      span.classList.add("font-semibold");
      span.classList.remove("font-medium");
    } else {
      link.classList.remove("bg-emerald-50", "text-emerald-700");
      link.classList.add("text-gray-600", "hover:bg-gray-50");
      span.classList.remove("font-semibold");
      span.classList.add("font-medium");
    }
  });
}

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    showView(link.dataset.view);
    history.replaceState({ view: link.dataset.view }, "");
  });
});

document.getElementById("logged-items-list").addEventListener("click", (e) => {
  const link = e.target.closest("a[data-view]");
  if (link) {
    e.preventDefault();
    showView(link.dataset.view);
    history.replaceState({ view: link.dataset.view }, "");
    return;
  }

  const removeBtn = e.target.closest(".remove-foodlog-item");
  if (removeBtn) {
    removeLoggedItem(Number(removeBtn.dataset.index));
  }
});

document.getElementById("recipes-grid").addEventListener("click", (e) => {
  const card = e.target.closest(".recipe-card");
  if (card) {
    openMealDetails(card.dataset.mealId);
  }
});

document.getElementById("back-to-meals-btn").addEventListener("click", () => {
  history.back();
});

document.getElementById("meal-details-content").addEventListener("click", (e) => {
  const btn = e.target.closest("#log-meal-btn");
  if (!btn || btn.disabled) return;
  openLogMealModal();
});

document.getElementById("decrease-servings").addEventListener("click", () => {
  const input = document.getElementById("meal-servings");
  input.value = String(clampServings(Number(input.value) - 0.5));
  updateModalNutrition();
});

document.getElementById("increase-servings").addEventListener("click", () => {
  const input = document.getElementById("meal-servings");
  input.value = String(clampServings(Number(input.value) + 0.5));
  updateModalNutrition();
});

document.getElementById("meal-servings").addEventListener("input", () => {
  updateModalNutrition();
});

document.getElementById("meal-servings").addEventListener("change", () => {
  const input = document.getElementById("meal-servings");
  input.value = String(clampServings(input.value));
  updateModalNutrition();
});

document.getElementById("cancel-log-meal").addEventListener("click", closeLogMealModal);

document.getElementById("confirm-log-meal").addEventListener("click", () => {
  logMealToStorage();
  closeLogMealModal();
});

document.getElementById("clear-foodlog").addEventListener("click", () => {
  clearTodayFoodLog();
});

document.getElementById("log-meal-modal").addEventListener("click", (e) => {
  if (e.target.id === "log-meal-modal") {
    closeLogMealModal();
  }
});

document.getElementById("product-modal").addEventListener("click", (e) => {
  if (e.target.id === "product-modal") {
    closeProductModal();
    return;
  }

  if (e.target.closest(".close-product-modal")) {
    closeProductModal();
    return;
  }

  if (e.target.closest(".add-product-to-log")) {
    logProductToStorage();
    closeProductModal();
  }
});

window.addEventListener("popstate", (e) => {
  const view = e.state && e.state.view ? e.state.view : "meals";
  if (view === "meal-details" && e.state.mealId) {
    openMealDetails(e.state.mealId, false);
    return;
  }
  showView(view);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

function youtubeEmbed(url) {
  if (!url) return "";
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]+)/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : "";
}

function renderMealDetails(meal) {
  const tags = meal.tags || [];
  const ingredients = meal.ingredients || [];
  const steps = meal.instructions || [];
  const video = youtubeEmbed(meal.youtube);

  let badges = `<span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${meal.category}</span>`;
  if (meal.area && meal.area !== "Unknown" && meal.area !== "International") {
    badges += `<span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${meal.area}</span>`;
  }
  tags.forEach((tag) => {
    badges += `<span class="px-3 py-1 bg-purple-500 text-white text-sm font-semibold rounded-full">${tag}</span>`;
  });

  let ingredientsHtml = "";
  ingredients.forEach((item) => {
    ingredientsHtml += `
      <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors">
        <input type="checkbox" class="ingredient-checkbox w-5 h-5 text-emerald-600 rounded border-gray-300" />
        <span class="text-gray-700">
          <span class="font-medium text-gray-900">${item.measure}</span>
          ${item.ingredient}
        </span>
      </div>
    `;
  });

  let stepsHtml = "";
  steps.forEach((step, index) => {
    stepsHtml += `
      <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
        <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
          ${index + 1}
        </div>
        <p class="text-gray-700 leading-relaxed pt-2">${step}</p>
      </div>
    `;
  });

  const videoHtml = video
    ? `
      <div class="bg-white rounded-2xl shadow-lg p-6">
        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-video text-red-500"></i>
          Video Tutorial
        </h2>
        <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
          <iframe src="${video}" class="absolute inset-0 w-full h-full" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
        </div>
      </div>
    `
    : "";

  document.getElementById("meal-details-content").innerHTML = `
    <div class="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
      <div class="relative h-80 md:h-96">
        <img src="${meal.thumbnail}" alt="${meal.name}" class="w-full h-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
        <div class="absolute bottom-0 left-0 right-0 p-8">
          <div class="flex items-center gap-3 mb-3 flex-wrap">${badges}</div>
          <h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${meal.name}</h1>
        </div>
      </div>
    </div>

    <div class="flex flex-wrap gap-3 mb-8">
      <button id="log-meal-btn" class="flex items-center gap-2 px-6 py-3 bg-gray-300 text-gray-500 rounded-xl font-semibold cursor-not-allowed transition-all" data-meal-id="${meal.id}" disabled>
        <i class="fa-solid fa-spinner fa-spin"></i>
        <span>Calculating...</span>
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div class="lg:col-span-2 space-y-8">
        <div class="bg-white rounded-2xl shadow-lg p-6">
          <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <i class="fa-solid fa-list-check text-emerald-600"></i>
            Ingredients
            <span class="text-sm font-normal text-gray-500 ml-auto">${ingredients.length} items</span>
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${ingredientsHtml}
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-lg p-6">
          <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <i class="fa-solid fa-shoe-prints text-emerald-600"></i>
            Instructions
          </h2>
          <div class="space-y-4">
            ${stepsHtml}
          </div>
        </div>

        ${videoHtml}
      </div>

      <div class="space-y-6">
        <div class="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
          <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <i class="fa-solid fa-chart-pie text-emerald-600"></i>
            Nutrition Facts
          </h2>
          <div id="nutrition-facts-container">
            <div class="text-center py-8">
              <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 mb-4">
                <i class="fa-solid fa-calculator text-emerald-600 text-xl animate-pulse"></i>
              </div>
              <p class="text-gray-700 font-medium mb-1">Calculating Nutrition</p>
              <p class="text-sm text-gray-500">Analyzing ingredients...</p>
              <div class="mt-4 flex justify-center">
                <div class="flex space-x-1">
                  <div class="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style="animation-delay: 0ms"></div>
                  <div class="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style="animation-delay: 150ms"></div>
                  <div class="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" style="animation-delay: 300ms"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

async function openMealDetails(id, push = true) {
  showView("meal-details");
  if (push) {
    history.pushState({ view: "meal-details", mealId: id }, "");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });

  const container = document.getElementById("meal-details-content");
  container.innerHTML = `
    <div class="flex items-center justify-center py-24">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
    </div>
  `;

  const meal = await getMealById(id);
  if (!meal) {
    container.innerHTML = `<p class="text-center text-gray-500 py-24">Meal not found</p>`;
    return;
  }
  currentMeal = meal;
  currentNutrition = null;
  renderMealDetails(meal);
  await loadMealNutrition(meal);
}

let currentMeal = null;
let currentNutrition = null;
let currentProduct = null;

function restoreLogButton(mealId) {
  const btn = document.getElementById("log-meal-btn");
  if (!btn) return;
  btn.disabled = false;
  btn.className =
    "flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all cursor-pointer";
  btn.innerHTML = `
    <i class="fa-solid fa-clipboard-list"></i>
    <span>Log This Meal</span>
  `;
  btn.dataset.mealId = mealId;
}

function clampServings(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return 1;
  return Math.min(10, Math.max(0.5, Math.round(n * 2) / 2));
}

function getModalServings() {
  return clampServings(document.getElementById("meal-servings").value);
}

function updateModalNutrition() {
  const per = (currentNutrition && currentNutrition.perServing) || {};
  const servings = getModalServings();

  document.getElementById("modal-calories").textContent = Math.round(
    (per.calories || 0) * servings,
  );
  document.getElementById("modal-protein").textContent =
    `${Math.round((per.protein || 0) * servings)}g`;
  document.getElementById("modal-carbs").textContent =
    `${Math.round(Math.max(0, per.carbs || 0) * servings)}g`;
  document.getElementById("modal-fat").textContent =
    `${Math.round((per.fat || 0) * servings)}g`;
}

function fillLogModal({ image, name, title, servingsLabel }) {
  const modal = document.getElementById("log-meal-modal");
  const imageEl = document.getElementById("log-meal-image");
  const nameEl = document.getElementById("log-meal-name");
  const servingsInput = document.getElementById("meal-servings");

  imageEl.src = image || "";
  imageEl.alt = name || "";
  imageEl.style.display = image ? "" : "none";
  nameEl.textContent = name || "";
  document.getElementById("log-item-title").textContent = title;
  document.getElementById("log-item-servings-label").textContent = servingsLabel;
  servingsInput.value = "1";
  updateModalNutrition();
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function openLogMealModal() {
  if (!currentMeal) return;
  fillLogModal({
    image: currentMeal.thumbnail,
    name: currentMeal.name,
    title: "Log This Meal",
    servingsLabel: "Number of Servings",
  });
}

function closeLogMealModal() {
  const modal = document.getElementById("log-meal-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

const FOOD_LOG_KEY = "nutriplan-food-log";
const DAILY_GOALS = {
  calories: 2000,
  protein: 50,
  carbs: 250,
  fat: 65,
};

function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getFoodLog() {
  try {
    return JSON.parse(localStorage.getItem(FOOD_LOG_KEY)) || {};
  } catch {
    return {};
  }
}

function saveFoodLog(log) {
  localStorage.setItem(FOOD_LOG_KEY, JSON.stringify(log));
}

function emptyDay() {
  return {
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFat: 0,
    meals: [],
  };
}

function recalcDayTotals(day) {
  day.totalCalories = 0;
  day.totalProtein = 0;
  day.totalCarbs = 0;
  day.totalFat = 0;

  day.meals.forEach((item) => {
    const nutrition = item.nutrition || {};
    day.totalCalories += Math.round(Number(nutrition.calories) || 0);
    day.totalProtein += Math.round(Number(nutrition.protein) || 0);
    day.totalCarbs += Math.round(Number(nutrition.carbs) || 0);
    day.totalFat += Math.round(Number(nutrition.fat) || 0);
  });

  return day;
}

function logMealToStorage() {
  if (!currentMeal) return;

  const servings = getModalServings();
  const per = (currentNutrition && currentNutrition.perServing) || {};
  const now = new Date();
  const dateKey = getDateKey(now);

  const entry = {
    type: "meal",
    name: currentMeal.name,
    mealId: String(currentMeal.id),
    category: currentMeal.category,
    thumbnail: currentMeal.thumbnail,
    servings,
    nutrition: {
      calories: Math.round((per.calories || 0) * servings),
      protein: Math.round((per.protein || 0) * servings),
      carbs: Math.round(Math.max(0, per.carbs || 0) * servings),
      fat: Math.round((per.fat || 0) * servings),
    },
    loggedAt: now.toISOString(),
  };

  const log = getFoodLog();
  const day = log[dateKey] || emptyDay();
  if (!Array.isArray(day.meals)) day.meals = [];
  day.meals.push(entry);
  log[dateKey] = recalcDayTotals(day);
  saveFoodLog(log);
  renderFoodLog();
}

function nutrientAmount(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function logProductToStorage() {
  if (!currentProduct) return;

  const n = currentProduct.nutrients || {};
  const now = new Date();
  const dateKey = getDateKey(now);
  const salt = nutrientAmount(n.salt != null ? n.salt : n.sodium);

  const entry = {
    type: "product",
    name: currentProduct.name,
    brand: currentProduct.brand,
    barcode: currentProduct.barcode,
    serving: "100g",
    nutrition: {
      calories: nutrientAmount(n.calories),
      fat: nutrientAmount(n.fat),
      saturatedFat: nutrientAmount(n.saturatedFat),
      carbs: nutrientAmount(n.carbs),
      sugar: nutrientAmount(n.sugar),
      fiber: nutrientAmount(n.fiber),
      protein: nutrientAmount(n.protein),
      salt,
      sodium: nutrientAmount(n.sodium),
    },
    loggedAt: now.toISOString(),
  };

  const log = getFoodLog();
  const day = log[dateKey] || emptyDay();
  if (!Array.isArray(day.meals)) day.meals = [];
  day.meals.push(entry);
  log[dateKey] = recalcDayTotals(day);
  saveFoodLog(log);
  renderFoodLog();
}

function removeLoggedItem(index) {
  const log = getFoodLog();
  const dateKey = getDateKey();
  const day = log[dateKey];
  if (!day || !Array.isArray(day.meals) || !day.meals[index]) return;

  day.meals.splice(index, 1);
  if (!day.meals.length) {
    delete log[dateKey];
  } else {
    log[dateKey] = recalcDayTotals(day);
  }
  saveFoodLog(log);
  renderFoodLog();
}

function clearTodayFoodLog() {
  const log = getFoodLog();
  delete log[getDateKey()];
  saveFoodLog(log);
  renderFoodLog();
}

function renderNutrition(nutrition) {
  const container = document.getElementById("nutrition-facts-container");
  if (!container || !nutrition || !nutrition.perServing) {
    if (container) {
      container.innerHTML = `<p class="text-sm text-gray-500">Nutrition data not available</p>`;
    }
    return;
  }

  const per = nutrition.perServing;
  const totals = nutrition.totals || {};

  function macro(amount, daily) {
    const value = Math.max(0, Math.round(amount || 0));
    return {
      amount: value,
      dailyValue: Math.round((value / daily) * 100),
    };
  }

  const e = {
    caloriesPerServing: Math.round(per.calories || 0),
    totalCalories: Math.round(totals.calories || 0),
    macros: {
      protein: macro(per.protein, 50),
      carbs: macro(per.carbs, 300),
      fat: macro(per.fat, 65),
      fiber: macro(per.fiber, 25),
      sugar: macro(per.sugar, 50),
      saturatedFat: macro(per.saturatedFat, 20),
    },
    other: {
      cholesterol: Math.round(per.cholesterol || 0),
      sodium: Math.round(per.sodium || 0),
    },
  };

  container.innerHTML = `
    <p class="text-sm text-gray-500 mb-4">Per serving</p>

    <div class="text-center py-4 mb-4 bg-linear-to-br from-emerald-50 to-teal-50 rounded-xl">
      <p class="text-sm text-gray-600">Calories per serving</p>
      <p class="text-4xl font-bold text-emerald-600">${e.caloriesPerServing}</p>
      <p class="text-xs text-gray-500 mt-1">Total: ${e.totalCalories} cal</p>
    </div>

    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-emerald-500"></div>
          <span class="text-gray-700">Protein</span>
        </div>
        <span class="font-bold text-gray-900">${e.macros.protein.amount}g</span>
      </div>
      <div class="w-full bg-gray-100 rounded-full h-2">
        <div class="bg-emerald-500 h-2 rounded-full" style="width: ${Math.min(e.macros.protein.dailyValue, 100)}%"></div>
      </div>

      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-blue-500"></div>
          <span class="text-gray-700">Carbs</span>
        </div>
        <span class="font-bold text-gray-900">${e.macros.carbs.amount}g</span>
      </div>
      <div class="w-full bg-gray-100 rounded-full h-2">
        <div class="bg-blue-500 h-2 rounded-full" style="width: ${Math.min(e.macros.carbs.dailyValue, 100)}%"></div>
      </div>

      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-purple-500"></div>
          <span class="text-gray-700">Fat</span>
        </div>
        <span class="font-bold text-gray-900">${e.macros.fat.amount}g</span>
      </div>
      <div class="w-full bg-gray-100 rounded-full h-2">
        <div class="bg-purple-500 h-2 rounded-full" style="width: ${Math.min(e.macros.fat.dailyValue, 100)}%"></div>
      </div>

      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-orange-500"></div>
          <span class="text-gray-700">Fiber</span>
        </div>
        <span class="font-bold text-gray-900">${e.macros.fiber.amount}g</span>
      </div>
      <div class="w-full bg-gray-100 rounded-full h-2">
        <div class="bg-orange-500 h-2 rounded-full" style="width: ${Math.min(e.macros.fiber.dailyValue, 100)}%"></div>
      </div>

      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-pink-500"></div>
          <span class="text-gray-700">Sugar</span>
        </div>
        <span class="font-bold text-gray-900">${e.macros.sugar.amount}g</span>
      </div>
      <div class="w-full bg-gray-100 rounded-full h-2">
        <div class="bg-pink-500 h-2 rounded-full" style="width: ${Math.min(Math.round((e.macros.sugar.amount / 50) * 100), 100)}%"></div>
      </div>

      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-3 h-3 rounded-full bg-red-500"></div>
          <span class="text-gray-700">Saturated Fat</span>
        </div>
        <span class="font-bold text-gray-900">${e.macros.saturatedFat.amount}g</span>
      </div>
      <div class="w-full bg-gray-100 rounded-full h-2">
        <div class="bg-red-500 h-2 rounded-full" style="width: ${Math.min(e.macros.saturatedFat.dailyValue, 100)}%"></div>
      </div>
    </div>

    <div class="mt-6 pt-6 border-t border-gray-100">
      <h3 class="text-sm font-semibold text-gray-900 mb-3">Other</h3>
      <div class="grid grid-cols-2 gap-3 text-sm">
        <div class="flex justify-between">
          <span class="text-gray-600">Cholesterol</span>
          <span class="font-medium">${e.other.cholesterol}mg</span>
        </div>
        <div class="flex justify-between">
          <span class="text-gray-600">Sodium</span>
          <span class="font-medium">${e.other.sodium}mg</span>
        </div>
      </div>
    </div>
  `;
}

async function loadMealNutrition(meal) {
  try {
    const list = (meal.ingredients || []).map((item) =>
      `${item.measure} ${item.ingredient}`.trim(),
    );
    const nutrition = await analyzeNutrition(meal.name, list);
    currentNutrition = nutrition;
    renderNutrition(nutrition);
  } catch (err) {
    currentNutrition = null;
    const container = document.getElementById("nutrition-facts-container");
    if (container) {
      container.innerHTML = `<p class="text-sm text-gray-500">Nutrition data not available</p>`;
    }
  } finally {
    restoreLogButton(meal.id);
  }
}

async function loadAreas() {
  const areas = await getAreas();
  const container = document.getElementById("area-filters");

  let html =
    '<button class="area-filter-btn px-4 py-2 bg-emerald-600 text-white rounded-full font-medium text-sm whitespace-nowrap hover:bg-emerald-700 transition-all" data-area="">All Recipes</button>';

  areas.forEach((area) => {
    html += `<button class="area-filter-btn px-4 py-2 bg-gray-100 text-gray-700 rounded-full font-medium text-sm whitespace-nowrap hover:bg-gray-200 transition-all" data-area="${area.name}">${area.name}</button>`;
  });

  container.innerHTML = html;
}

async function loadCategories() {
  const categories = (await getCategories()).slice(0, 12);
  const container = document.getElementById("categories-grid");
  const colors = {
    Beef: {
      bg: "from-red-50 to-rose-50",
      border: "border-red-200 hover:border-red-400",
      iconFrom: "from-red-400",
      iconTo: "to-rose-500",
    },
    Chicken: {
      bg: "from-amber-50 to-orange-50",
      border: "border-amber-200 hover:border-amber-400",
      iconFrom: "from-amber-400",
      iconTo: "to-orange-500",
    },
    Dessert: {
      bg: "from-pink-50 to-rose-50",
      border: "border-pink-200 hover:border-pink-400",
      iconFrom: "from-pink-400",
      iconTo: "to-rose-500",
    },
    Lamb: {
      bg: "from-orange-50 to-amber-50",
      border: "border-orange-200 hover:border-orange-400",
      iconFrom: "from-orange-400",
      iconTo: "to-amber-500",
    },
    Miscellaneous: {
      bg: "from-slate-50 to-gray-50",
      border: "border-slate-200 hover:border-slate-400",
      iconFrom: "from-slate-400",
      iconTo: "to-gray-500",
    },
    Pasta: {
      bg: "from-yellow-50 to-amber-50",
      border: "border-yellow-200 hover:border-yellow-400",
      iconFrom: "from-yellow-400",
      iconTo: "to-amber-500",
    },
    Pork: {
      bg: "from-rose-50 to-red-50",
      border: "border-rose-200 hover:border-rose-400",
      iconFrom: "from-rose-400",
      iconTo: "to-red-500",
    },
    Seafood: {
      bg: "from-cyan-50 to-blue-50",
      border: "border-cyan-200 hover:border-cyan-400",
      iconFrom: "from-cyan-400",
      iconTo: "to-blue-500",
    },
    Side: {
      bg: "from-green-50 to-emerald-50",
      border: "border-green-200 hover:border-green-400",
      iconFrom: "from-green-400",
      iconTo: "to-emerald-500",
    },
    Starter: {
      bg: "from-teal-50 to-cyan-50",
      border: "border-teal-200 hover:border-teal-400",
      iconFrom: "from-teal-400",
      iconTo: "to-cyan-500",
    },
    Vegan: {
      bg: "from-emerald-50 to-green-50",
      border: "border-emerald-200 hover:border-emerald-400",
      iconFrom: "from-emerald-400",
      iconTo: "to-green-500",
    },
    Vegetarian: {
      bg: "from-lime-50 to-green-50",
      border: "border-lime-200 hover:border-lime-400",
      iconFrom: "from-lime-400",
      iconTo: "to-green-500",
    },
    Breakfast: {
      bg: "from-amber-50 to-orange-50",
      border: "border-amber-200 hover:border-amber-400",
      iconFrom: "from-amber-400",
      iconTo: "to-orange-500",
    },
    Goat: {
      bg: "from-stone-50 to-amber-50",
      border: "border-stone-200 hover:border-stone-400",
      iconFrom: "from-stone-400",
      iconTo: "to-amber-500",
    },
  };
  const icons = {
    Beef: "fa-drumstick-bite",
    Chicken: "fa-drumstick-bite",
    Dessert: "fa-cake-candles",
    Lamb: "fa-drumstick-bite",
    Pasta: "fa-bowl-food",
    Pork: "fa-bacon",
    Seafood: "fa-fish",
    Side: "fa-plate-wheat",
    Starter: "fa-utensils",
    Vegan: "fa-leaf",
    Vegetarian: "fa-seedling",
    Breakfast: "fa-mug-hot",
    Miscellaneous: "fa-bowl-rice",
    Goat: "fa-drumstick-bite",
  };

  let html = "";
  categories.forEach((category) => {
    const style = colors[category.name] || colors.Miscellaneous;
    const icon = icons[category.name] || "fa-utensils";
    html += `
      <div class="category-card bg-gradient-to-br ${style.bg} rounded-xl p-3 border ${style.border} hover:shadow-md cursor-pointer transition-all group" data-category="${category.name}">
        <div class="flex items-center gap-2.5">
          <div class="text-white w-9 h-9 bg-gradient-to-br ${style.iconFrom} ${style.iconTo} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
            <i class="fa-solid ${icon}"></i>
          </div>
          <div>
            <h3 class="text-sm font-bold text-gray-900">${category.name}</h3>
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

let currentCategory = "";
let currentArea = "";
let currentQuery = "chicken";

function setActiveArea(area) {
  document.querySelectorAll(".area-filter-btn").forEach((btn) => {
    const active = btn.dataset.area === area;
    if (active) {
      btn.classList.add("bg-emerald-600", "text-white", "hover:bg-emerald-700");
      btn.classList.remove("bg-gray-100", "text-gray-700", "hover:bg-gray-200");
    } else {
      btn.classList.remove(
        "bg-emerald-600",
        "text-white",
        "hover:bg-emerald-700",
      );
      btn.classList.add("bg-gray-100", "text-gray-700", "hover:bg-gray-200");
    }
  });
}

function renderRecipes(meals) {
  const container = document.getElementById("recipes-grid");

  if (!meals.length) {
    container.innerHTML = `
      <div class="col-span-4 flex flex-col items-center justify-center py-12 text-center">
        <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <i class="fa-solid fa-search text-gray-400 text-2xl"></i>
        </div>
        <p class="text-gray-500 text-lg">No recipes found</p>
        <p class="text-gray-400 text-sm mt-2">Try another category or area</p>
      </div>
    `;
    return;
  }

  let html = "";
  meals.forEach((meal) => {
    const area = meal.area || "International";
    const desc = Array.isArray(meal.instructions)
      ? meal.instructions[0]
      : "Delicious recipe to try!";
    const areaBadge =
      meal.area && meal.area !== "Unknown" && meal.area !== "International"
        ? `<span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-lg"><i class="fa-solid fa-globe mr-1 text-blue-600"></i>${meal.area}</span>`
        : "";

    html += `
      <div class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group" data-meal-id="${meal.id}">
        <div class="relative h-48 overflow-hidden">
          <img class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" src="${meal.thumbnail}" alt="${meal.name}" loading="lazy" />
          <div class="absolute bottom-3 left-3 flex gap-2">
            <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-full text-gray-700">${meal.category}</span>
            ${areaBadge}
          </div>
        </div>
        <div class="p-4">
          <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">${meal.name}</h3>
          <p class="text-xs text-gray-600 mb-3 line-clamp-2">${desc}</p>
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-gray-900">
              <i class="fa-solid fa-utensils text-emerald-600 mr-1"></i>
              ${meal.category}
            </span>
            <span class="font-semibold text-gray-500">
              <i class="fa-solid fa-globe text-blue-500 mr-1"></i>
              ${area}
            </span>
          </div>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

async function loadRecipes() {
  const container = document.getElementById("recipes-grid");
  container.innerHTML = `
    <div class="col-span-4 flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
    </div>
  `;

  let data;
  if (currentQuery) {
    data = await searchMeals(currentQuery, 25);
  } else {
    data = await getMeals({
      category: currentCategory,
      area: currentArea,
      limit: 25,
    });
  }

  document.getElementById("recipes-count").textContent =
    `Showing ${data.meals.length} recipes`;
  renderRecipes(data.meals);
}

document.getElementById("area-filters").addEventListener("click", (e) => {
  const btn = e.target.closest(".area-filter-btn");
  if (!btn) return;

  currentArea = btn.dataset.area || "";
  currentCategory = "";
  currentQuery = "";
  document.getElementById("search-input").value = "";
  setActiveArea(currentArea);
  loadRecipes();
});

document.getElementById("categories-grid").addEventListener("click", (e) => {
  const card = e.target.closest(".category-card");
  if (!card) return;

  currentCategory = card.dataset.category;
  currentArea = "";
  currentQuery = "";
  document.getElementById("search-input").value = "";
  setActiveArea("");
  loadRecipes();
  document
    .getElementById("all-recipes-section")
    .scrollIntoView({ behavior: "smooth" });
});

let searchTimer;
document.getElementById("search-input").addEventListener("input", (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentQuery = e.target.value.trim();
    if (currentQuery) {
      currentCategory = "";
      currentArea = "";
      setActiveArea("");
    }
    loadRecipes();
  }, 400);
});

let currentProductCategory = "";
let currentProductQuery = "";
let currentNutriGrade = "";
let currentProducts = [];
let currentProductsTotal = 0;

async function loadProductCategories() {
  const container = document.getElementById("product-categories");
  container.innerHTML = `
    <div class="flex items-center gap-2 text-sm text-gray-500 py-2">
      <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-emerald-600"></div>
      Loading categories...
    </div>
  `;

  const categories = await getProductCategories();
  const gradients = {
    breakfast_cereals: "from-amber-500 to-orange-500",
    "breakfast-cereals": "from-amber-500 to-orange-500",
    beverages: "from-blue-500 to-cyan-500",
    snacks: "from-purple-500 to-pink-500",
    dairy: "from-sky-400 to-blue-500",
    dairies: "from-sky-400 to-blue-500",
    fruits: "from-red-500 to-rose-500",
    vegetables: "from-green-500 to-emerald-500",
    breads: "from-amber-600 to-yellow-500",
    meats: "from-red-600 to-rose-600",
    frozen_foods: "from-cyan-500 to-blue-600",
    "frozen-foods": "from-cyan-500 to-blue-600",
    sauces: "from-orange-500 to-red-500",
  };
  const icons = {
    snacks: "fa-cookie",
    beverages: "fa-glass-water",
    dairies: "fa-cheese",
    dairy: "fa-cheese",
    cheeses: "fa-cheese",
    yogurts: "fa-bowl-food",
    chocolates: "fa-cookie-bite",
    biscuits: "fa-cookie",
    "ice-creams": "fa-ice-cream",
    "breakfast-cereals": "fa-bowl-rice",
    breakfast_cereals: "fa-bowl-rice",
    breads: "fa-bread-slice",
    fruits: "fa-apple-whole",
    vegetables: "fa-carrot",
    meats: "fa-drumstick-bite",
    frozen_foods: "fa-snowflake",
    "frozen-foods": "fa-snowflake",
    sauces: "fa-bottle-droplet",
  };

  if (!categories.length) {
    container.innerHTML = `<p class="text-sm text-gray-500 py-2">No categories found</p>`;
    return;
  }

  container.innerHTML = categories
    .map((category) => {
      const gradient = gradients[category.id] || "from-gray-500 to-gray-600";
      const icon = icons[category.id] || "fa-basket-shopping";
      return `
        <button
          class="product-category-btn flex-shrink-0 px-5 py-3 bg-gradient-to-r ${gradient} text-white rounded-xl font-semibold hover:shadow-lg transition-all"
          data-category="${category.id}"
        >
          <i class="fa-solid ${icon} mr-2"></i>${category.name}
        </button>
      `;
    })
    .join("");

  currentProductCategory = categories[0].id;
  setActiveProductCategory(currentProductCategory);
  loadProducts();
}

function setActiveProductCategory(id) {
  document.querySelectorAll(".product-category-btn").forEach((btn) => {
    const active = btn.dataset.category === id;
    btn.classList.toggle("ring-4", active);
    btn.classList.toggle("ring-white", active);
    btn.classList.toggle("shadow-lg", active);
    btn.classList.toggle("opacity-60", !active && Boolean(id));
    btn.classList.toggle("opacity-100", active || !id);
  });
}

const nutriStyles = {
  "": {
    active: "bg-gray-100 text-gray-700 ring-2 ring-gray-900",
    inactive: "bg-gray-100 text-gray-700 hover:bg-gray-200",
  },
  a: {
    active: "bg-green-100 text-green-700 ring-2 ring-gray-900",
    inactive: "bg-green-100 text-green-700 hover:bg-green-200",
  },
  b: {
    active: "bg-lime-100 text-lime-700 ring-2 ring-gray-900",
    inactive: "bg-lime-100 text-lime-700 hover:bg-lime-200",
  },
  c: {
    active: "bg-yellow-100 text-yellow-700 ring-2 ring-gray-900",
    inactive: "bg-yellow-100 text-yellow-700 hover:bg-yellow-200",
  },
  d: {
    active: "bg-orange-100 text-orange-700 ring-2 ring-gray-900",
    inactive: "bg-orange-100 text-orange-700 hover:bg-orange-200",
  },
  e: {
    active: "bg-red-100 text-red-700 ring-2 ring-gray-900",
    inactive: "bg-red-100 text-red-700 hover:bg-red-200",
  },
};

function setActiveNutriGrade(grade) {
  document.querySelectorAll(".nutri-score-filter").forEach((btn) => {
    const g = btn.dataset.grade;
    const style = nutriStyles[g] || nutriStyles[""];
    const active = g === grade;
    btn.className = `nutri-score-filter px-4 py-2 rounded-lg text-sm font-bold transition-all ${
      active ? style.active : style.inactive
    }`;
  });
}

function formatNutrient(value) {
  const n = Number(value) || 0;
  if (n === 0) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function renderProducts(products) {
  const container = document.getElementById("products-grid");
  const gradeColors = {
    a: "bg-green-500",
    b: "bg-lime-500",
    c: "bg-yellow-500",
    d: "bg-orange-500",
    e: "bg-red-500",
  };
  const novaColors = {
    1: "bg-green-500",
    2: "bg-lime-500",
    3: "bg-orange-500",
    4: "bg-red-500",
  };

  if (!products.length) {
    container.innerHTML = `
      <div class="col-span-4 flex flex-col items-center justify-center py-12 text-center">
        <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <i class="text-2xl text-gray-400" data-fa-i2svg=""><svg class="svg-inline--fa fa-magnifying-glass" data-prefix="fas" data-icon="magnifying-glass" role="img" viewBox="0 0 512 512" aria-hidden="true" data-fa-i2svg=""><path fill="currentColor" d="M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376C296.3 401.1 253.9 416 208 416 93.1 416 0 322.9 0 208S93.1 0 208 0 416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z"></path></svg></i>
        </div>
        <p class="text-gray-500 text-lg">No products found</p>
        <p class="text-gray-400 text-sm mt-2">Try another search or category</p>
      </div>
    `;
    return;
  }

  container.innerHTML = products
    .map((product, index) => {
      const grade = (product.nutritionGrade || "").toLowerCase();
      const nutrients = product.nutrients || {};
      const calories = Math.round(nutrients.calories || 0);
      const gradeBadge = gradeColors[grade]
        ? `<div class="absolute top-2 left-2 ${gradeColors[grade]} text-white text-xs font-bold px-2 py-1 rounded uppercase">Nutri-Score ${grade}</div>`
        : "";
      const novaBadge = product.novaGroup
        ? `<div class="absolute top-2 right-2 ${novaColors[product.novaGroup] || "bg-gray-500"} text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center" title="NOVA ${product.novaGroup}">${product.novaGroup}</div>`
        : "";
      const image = product.image
        ? `<img class="absolute inset-0 w-full h-full object-contain group-hover:scale-110 transition-transform duration-300" src="${product.image}" alt="${product.name}" loading="lazy" onerror="this.remove()" />`
        : "";

      return `
        <div class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group" data-barcode="${product.barcode || ""}" data-index="${index}">
          <div class="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
            <i class="fa-solid fa-image text-gray-300 text-4xl"></i>
            ${image}
            ${gradeBadge}
            ${novaBadge}
          </div>
          <div class="p-4">
            <p class="text-xs text-emerald-600 font-semibold mb-1 truncate">${product.brand || "Unknown brand"}</p>
            <h3 class="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-emerald-600 transition-colors">${product.name || "Unnamed product"}</h3>
            <div class="flex items-center gap-3 text-xs text-gray-500 mb-3">
              <span><i class="fa-solid fa-fire mr-1"></i>${calories} kcal/100g</span>
            </div>
            <div class="grid grid-cols-4 gap-1 text-center">
              <div class="bg-emerald-50 rounded p-1.5">
                <p class="text-xs font-bold text-emerald-700">${formatNutrient(nutrients.protein)}g</p>
                <p class="text-[10px] text-gray-500">Protein</p>
              </div>
              <div class="bg-blue-50 rounded p-1.5">
                <p class="text-xs font-bold text-blue-700">${formatNutrient(nutrients.carbs)}g</p>
                <p class="text-[10px] text-gray-500">Carbs</p>
              </div>
              <div class="bg-purple-50 rounded p-1.5">
                <p class="text-xs font-bold text-purple-700">${formatNutrient(nutrients.fat)}g</p>
                <p class="text-[10px] text-gray-500">Fat</p>
              </div>
              <div class="bg-orange-50 rounded p-1.5">
                <p class="text-xs font-bold text-orange-700">${formatNutrient(nutrients.sugar)}g</p>
                <p class="text-[10px] text-gray-500">Sugar</p>
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function showFilteredProducts() {
  const products = currentNutriGrade
    ? currentProducts.filter(
        (product) =>
          (product.nutritionGrade || "").toLowerCase() === currentNutriGrade,
      )
    : currentProducts;

  const countEl = document.getElementById("products-count");
  countEl.textContent = `Showing ${products.length} products`;
  renderProducts(products);
}

async function loadProducts() {
  const container = document.getElementById("products-grid");
  document.getElementById("products-count").textContent = "Loading products...";
  container.innerHTML = `
    <div class="col-span-4 flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
    </div>
  `;

  let data;
  if (currentProductQuery) {
    data = await searchProducts(currentProductQuery);
  } else {
    data = await getProductsByCategory(currentProductCategory);
  }

  currentProducts = data.products;
  currentProductsTotal = data.total;
  showFilteredProducts();
}

function restoreFirstProductCategory() {
  const first = document.querySelector(".product-category-btn");
  if (!first) return;
  currentProductCategory = first.dataset.category;
  setActiveProductCategory(currentProductCategory);
}

function runProductSearch() {
  const query = document.getElementById("product-search-input").value.trim();
  currentProductQuery = query;
  if (query) {
    currentProductCategory = "";
    setActiveProductCategory("");
  } else if (!currentProductCategory) {
    restoreFirstProductCategory();
  }
  loadProducts();
}

document.getElementById("product-categories").addEventListener("click", (e) => {
  const btn = e.target.closest(".product-category-btn");
  if (!btn) return;

  currentProductCategory = btn.dataset.category;
  currentProductQuery = "";
  document.getElementById("product-search-input").value = "";
  setActiveProductCategory(currentProductCategory);
  loadProducts();
});

document
  .getElementById("search-product-btn")
  .addEventListener("click", runProductSearch);

document
  .getElementById("product-search-input")
  .addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runProductSearch();
    }
  });

let productSearchTimer;
document
  .getElementById("product-search-input")
  .addEventListener("input", (e) => {
    clearTimeout(productSearchTimer);
    productSearchTimer = setTimeout(() => {
      const query = e.target.value.trim();
      if (!query && !currentProductQuery) return;
      currentProductQuery = query;
      if (query) {
        currentProductCategory = "";
        setActiveProductCategory("");
      } else if (!currentProductCategory) {
        restoreFirstProductCategory();
      }
      loadProducts();
    }, 400);
  });

document.querySelectorAll(".nutri-score-filter").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentNutriGrade = btn.dataset.grade || "";
    setActiveNutriGrade(currentNutriGrade);
    showFilteredProducts();
  });
});

document.getElementById("products-grid").addEventListener("click", (e) => {
  const card = e.target.closest(".product-card");
  if (!card) return;
  openProductFromCard(card);
});

document.getElementById("lookup-barcode-btn").addEventListener("click", () => {
  lookupBarcode();
});

document.getElementById("barcode-input").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    lookupBarcode();
  }
});

function getNutriScoreInfo(grade) {
  const colors = {
    a: { bg: "#038141", light: "#03814120", text: "Excellent" },
    b: { bg: "#85bb2f", light: "#85bb2f20", text: "Good" },
    c: { bg: "#fecb02", light: "#fecb0220", text: "Fair" },
    d: { bg: "#ee8100", light: "#ee810020", text: "Poor" },
    e: { bg: "#e63e11", light: "#e63e1120", text: "Bad" },
  };
  return colors[(grade || "").toLowerCase()] || null;
}

function getNovaInfo(group) {
  const colors = {
    1: { bg: "#038141", light: "#03814120", text: "Unprocessed" },
    2: { bg: "#85bb2f", light: "#85bb2f20", text: "Processed culinary" },
    3: { bg: "#ee8100", light: "#ee810020", text: "Processed" },
    4: { bg: "#e63e11", light: "#e63e1120", text: "Ultra-processed" },
  };
  return colors[String(group)] || null;
}

function formatModalGrams(value, digits = 1) {
  return (Number(value) || 0).toFixed(digits);
}

function barWidth(value, max) {
  return Math.min(((Number(value) || 0) / max) * 100, 100);
}

function closeProductModal() {
  const modal = document.getElementById("product-modal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  document.body.style.overflow = "";
}

function showProductDetails(product) {
  if (!product) return;

  currentProduct = product;
  const nutrients = product.nutrients || {};
  const nutriScore = getNutriScoreInfo(product.nutritionGrade);
  const nova = getNovaInfo(product.novaGroup);
  const calories = Math.round(Number(nutrients.calories) || 0);
  const protein = Number(nutrients.protein) || 0;
  const carbs = Number(nutrients.carbs) || 0;
  const fat = Number(nutrients.fat) || 0;
  const sugar = Number(nutrients.sugar) || 0;
  const saturatedFat = Number(nutrients.saturatedFat) || 0;
  const fiber = Number(nutrients.fiber) || 0;
  const salt = Number(nutrients.salt != null ? nutrients.salt : nutrients.sodium) || 0;
  const description = product.servingSize || product.quantity || "";

  const image = `
    <i class="fa-solid fa-box text-4xl text-gray-400"></i>
    ${
      product.image
        ? `<img src="${product.image}" alt="${product.name || ""}" class="absolute inset-0 w-full h-full object-contain bg-gray-100" onerror="this.remove()" />`
        : ""
    }
  `;

  const nutriBadge = nutriScore
    ? `
      <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg" style="background-color: ${nutriScore.light}">
        <span class="w-8 h-8 rounded flex items-center justify-center text-white font-bold" style="background-color: ${nutriScore.bg}">
          ${(product.nutritionGrade || "").toUpperCase()}
        </span>
        <div>
          <p class="text-xs font-bold" style="color: ${nutriScore.bg}">Nutri-Score</p>
          <p class="text-[10px] text-gray-600">${nutriScore.text}</p>
        </div>
      </div>
    `
    : "";

  const novaBadge = nova
    ? `
      <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg" style="background-color: ${nova.light}">
        <span class="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold" style="background-color: ${nova.bg}">
          ${product.novaGroup}
        </span>
        <div>
          <p class="text-xs font-bold" style="color: ${nova.bg}">NOVA</p>
          <p class="text-[10px] text-gray-600">${nova.text}</p>
        </div>
      </div>
    `
    : "";

  const extraInfo = product.ingredients
    ? `
      <div class="bg-gray-50 rounded-xl p-5 mb-6">
        <h3 class="font-bold text-gray-900 mb-3 flex items-center gap-2">
          <i class="fa-solid fa-list text-gray-600"></i>
          Ingredients
        </h3>
        <p class="text-sm text-gray-600 leading-relaxed">${product.ingredients}</p>
      </div>
    `
    : "";

  document.getElementById("product-modal-content").innerHTML = `
    <div class="p-6">
      <div class="flex items-start gap-6 mb-6">
        <div class="w-32 h-32 bg-gray-100 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 relative">
          ${image}
        </div>
        <div class="flex-1">
          <p class="text-sm text-emerald-600 font-semibold mb-1">${product.brand || "Unknown Brand"}</p>
          <h2 class="text-2xl font-bold text-gray-900 mb-2">${product.name || "Product Name"}</h2>
          <p class="text-sm text-gray-500 mb-3">${description}</p>
          <div class="flex items-center gap-3 flex-wrap">
            ${nutriBadge}
            ${novaBadge}
          </div>
        </div>
        <button type="button" class="close-product-modal text-gray-400 hover:text-gray-600">
          <i class="fa-solid fa-xmark text-2xl"></i>
        </button>
      </div>

      <div class="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-5 mb-6 border border-emerald-200">
        <h3 class="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <i class="fa-solid fa-chart-pie text-emerald-600"></i>
          Nutrition Facts <span class="text-sm font-normal text-gray-500">(per 100g)</span>
        </h3>

        <div class="text-center mb-4 pb-4 border-b border-emerald-200">
          <p class="text-4xl font-bold text-gray-900">${calories}</p>
          <p class="text-sm text-gray-500">Calories</p>
        </div>

        <div class="grid grid-cols-4 gap-4">
          <div class="text-center">
            <div class="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div class="bg-emerald-500 h-2 rounded-full" style="width: ${barWidth(protein, 50)}%"></div>
            </div>
            <p class="text-lg font-bold text-emerald-600">${formatModalGrams(protein)}g</p>
            <p class="text-xs text-gray-500">Protein</p>
          </div>
          <div class="text-center">
            <div class="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div class="bg-blue-500 h-2 rounded-full" style="width: ${barWidth(carbs, 100)}%"></div>
            </div>
            <p class="text-lg font-bold text-blue-600">${formatModalGrams(carbs)}g</p>
            <p class="text-xs text-gray-500">Carbs</p>
          </div>
          <div class="text-center">
            <div class="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div class="bg-purple-500 h-2 rounded-full" style="width: ${barWidth(fat, 100)}%"></div>
            </div>
            <p class="text-lg font-bold text-purple-600">${formatModalGrams(fat)}g</p>
            <p class="text-xs text-gray-500">Fat</p>
          </div>
          <div class="text-center">
            <div class="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div class="bg-orange-500 h-2 rounded-full" style="width: ${barWidth(sugar, 50)}%"></div>
            </div>
            <p class="text-lg font-bold text-orange-600">${formatModalGrams(sugar)}g</p>
            <p class="text-xs text-gray-500">Sugar</p>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-emerald-200">
          <div class="text-center">
            <p class="text-sm font-semibold text-gray-900">${formatModalGrams(saturatedFat)}g</p>
            <p class="text-xs text-gray-500">Saturated Fat</p>
          </div>
          <div class="text-center">
            <p class="text-sm font-semibold text-gray-900">${formatModalGrams(fiber)}g</p>
            <p class="text-xs text-gray-500">Fiber</p>
          </div>
          <div class="text-center">
            <p class="text-sm font-semibold text-gray-900">${formatModalGrams(salt, 2)}g</p>
            <p class="text-xs text-gray-500">Salt</p>
          </div>
        </div>
      </div>

      ${extraInfo}

      <div class="flex gap-3">
        <button type="button" class="add-product-to-log flex-1 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-all" data-barcode="${product.barcode || ""}">
          <i class="fa-solid fa-plus mr-2"></i>Log This Food
        </button>
        <button type="button" class="close-product-modal flex-1 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-all">
          Close
        </button>
      </div>
    </div>
  `;

  const modal = document.getElementById("product-modal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
}

async function openProductFromCard(card) {
  const barcode = card.dataset.barcode;
  let product = currentProducts.find((item) => item.barcode === barcode);

  if (!product) {
    const index = Number(card.dataset.index);
    product = currentProducts[index];
  }

  if (!product) return;

  if (barcode) {
    try {
      const details = await getProductByBarcode(barcode);
      if (details) product = { ...product, ...details };
    } catch (error) {
      console.error("Product lookup failed:", error);
    }
  }

  showProductDetails(product);
}

async function lookupBarcode() {
  const input = document.getElementById("barcode-input");
  const barcode = input.value.trim();
  if (!barcode) return;

  const container = document.getElementById("products-grid");
  document.getElementById("products-count").textContent = "Looking up barcode...";
  container.innerHTML = `
    <div class="col-span-4 flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
    </div>
  `;

  try {
    const product = await getProductByBarcode(barcode);
    if (!product || !product.name) {
      currentProducts = [];
      currentProductsTotal = 0;
      showFilteredProducts();
      return;
    }

    currentProductQuery = "";
    currentProductCategory = "";
    currentNutriGrade = "";
    setActiveProductCategory("");
    setActiveNutriGrade("");
    currentProducts = [product];
    currentProductsTotal = 1;
    showFilteredProducts();
    showProductDetails(product);
  } catch (error) {
    console.error("Barcode lookup failed:", error);
    currentProducts = [];
    currentProductsTotal = 0;
    showFilteredProducts();
  }
}

function setFoodLogDate() {
  const el = document.getElementById("foodlog-date");
  if (!el) return;

  el.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function setMacroProgress(kind, value, goal, unit) {
  const label = document.getElementById(`today-${kind}-label`);
  const bar = document.getElementById(`today-${kind}-bar`);
  if (label) label.textContent = `${value} / ${goal} ${unit}`;
  if (bar) bar.style.width = `${Math.min((value / goal) * 100, 100)}%`;
}

function renderTodayNutrition(day) {
  const totals = day || emptyDay();
  setMacroProgress("calories", totals.totalCalories, DAILY_GOALS.calories, "kcal");
  setMacroProgress("protein", totals.totalProtein, DAILY_GOALS.protein, "g");
  setMacroProgress("carbs", totals.totalCarbs, DAILY_GOALS.carbs, "g");
  setMacroProgress("fat", totals.totalFat, DAILY_GOALS.fat, "g");
}

function renderLoggedItems(day) {
  const list = document.getElementById("logged-items-list");
  const countEl = document.getElementById("logged-items-count");
  const clearBtn = document.getElementById("clear-foodlog");
  const meals = (day && day.meals) || [];

  if (countEl) countEl.textContent = `Logged Items (${meals.length})`;
  if (clearBtn) clearBtn.style.display = meals.length ? "" : "none";
  if (!list) return;

  if (!meals.length) {
    list.innerHTML = `
      <div class="text-center py-8 text-gray-500">
        <div class="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <i class="fa-solid fa-utensils"></i>
        </div>
        <p class="font-medium">No food logged today</p>
        <p class="text-gray-400 text-sm mb-4">
          Start tracking your nutrition by logging meals or scanning products
        </p>
        <div class="flex justify-center gap-3">
          <a href="#meals" data-view="meals" class="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-all">
            <i class="fa-solid fa-plus"></i> Browse Recipes
          </a>
          <a href="#products" data-view="products" class="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all">
            <i class="fa-solid fa-barcode"></i> Scan Product
          </a>
        </div>
      </div>
    `;
    return;
  }

  list.innerHTML = meals
    .map((item, index) => {
      const nutrition = item.nutrition || {};
      const calories = Math.round(nutrition.calories || 0);
      const protein = Math.round(nutrition.protein || 0);
      const carbs = Math.round(nutrition.carbs || 0);
      const fat = Math.round(nutrition.fat || 0);
      const servings = item.servings || item.serving || 1;
      const servingLabel =
        item.type === "product"
          ? item.serving || "1 serving"
          : `${servings} serving${Number(servings) === 1 ? "" : "s"}`;
      const typeLabel = item.type === "product" ? "Product" : "Recipe";
      const loggedTime = item.loggedAt
        ? new Date(item.loggedAt).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          })
        : "";
      const image = item.thumbnail
        ? `<img src="${item.thumbnail}" alt="${item.name}" class="w-14 h-14 rounded-xl object-cover" />`
        : `<div class="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center"><i class="fa-solid fa-barcode text-gray-400"></i></div>`;

      return `
        <div class="flex items-center justify-between bg-gray-50 rounded-xl p-4 hover:bg-gray-100 transition-all">
          <div class="flex items-center gap-4">
            ${image}
            <div>
              <p class="font-semibold text-gray-900">${item.name}</p>
              <p class="text-sm text-gray-500">
                ${servingLabel}
                <span class="mx-1">•</span>
                <span class="text-emerald-600">${typeLabel}</span>
              </p>
              ${loggedTime ? `<p class="text-xs text-gray-400 mt-1">${loggedTime}</p>` : ""}
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div class="text-right">
              <p class="text-lg font-bold text-emerald-600">${calories}</p>
              <p class="text-xs text-gray-500">kcal</p>
            </div>
            <div class="hidden md:flex gap-2 text-xs text-gray-500">
              <span class="px-2 py-1 bg-blue-50 rounded">${protein}g P</span>
              <span class="px-2 py-1 bg-amber-50 rounded">${carbs}g C</span>
              <span class="px-2 py-1 bg-purple-50 rounded">${fat}g F</span>
            </div>
            <button type="button" class="remove-foodlog-item text-gray-400 hover:text-red-500 transition-all p-2" data-index="${index}">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderWeeklyOverview() {
  const container = document.getElementById("weekly-overview");
  if (!container) return;

  const log = getFoodLog();
  const today = new Date();
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    days.push(date);
  }

  let weekCalories = 0;
  let weekItems = 0;
  let daysOnGoal = 0;

  container.innerHTML = days
    .map((date) => {
      const day = log[getDateKey(date)];
      const calories = day ? day.totalCalories : 0;
      const items = day && Array.isArray(day.meals) ? day.meals.length : 0;
      weekCalories += calories;
      weekItems += items;
      if (calories > 0 && calories <= DAILY_GOALS.calories) daysOnGoal += 1;

      const isToday = date.toDateString() === today.toDateString();
      const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
      const dayNum = date.getDate();
      const calorieClass = calories > 0 ? "text-gray-900" : "text-gray-300";

      return `
        <div class="text-center ${isToday ? "bg-indigo-100 rounded-xl" : ""} p-2">
          <p class="text-xs text-gray-500 mb-1">${weekday}</p>
          <p class="text-sm font-medium text-gray-900">${dayNum}</p>
          <div class="mt-2 ${calorieClass}">
            <p class="text-lg font-bold">${calories}</p>
            <p class="text-xs">kcal</p>
          </div>
        </div>
      `;
    })
    .join("");

  const averageEl = document.getElementById("weekly-average");
  const itemsEl = document.getElementById("weekly-items");
  const goalEl = document.getElementById("days-on-goal");
  if (averageEl) averageEl.textContent = `${Math.round(weekCalories / 7)} kcal`;
  if (itemsEl) itemsEl.textContent = `${weekItems} items`;
  if (goalEl) goalEl.textContent = `${daysOnGoal} / 7`;
}

function renderFoodLog() {
  const day = getFoodLog()[getDateKey()] || emptyDay();
  setFoodLogDate();
  renderTodayNutrition(day);
  renderLoggedItems(day);
  renderWeeklyOverview();
}

history.replaceState({ view: "meals" }, "");
showView("meals");
document.getElementById("search-input").value = "chicken";
loadAreas();
loadCategories();
loadRecipes();
loadProductCategories();
renderFoodLog();
