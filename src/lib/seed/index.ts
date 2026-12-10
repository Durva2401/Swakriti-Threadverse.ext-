import { categories, makers } from "./catalog";
import { products as rawProducts } from "./products";
import { reviews, freelancers, pods, tasks, makerApplications, verificationDocuments, seedStarterKits } from "./ops";
import { seedOrders, DEMO_CUSTOMER_ID, DEMO_CUSTOMER_EMAIL } from "./orders";

// Product ratings are derived from seed reviews so they always agree.
const products = rawProducts.map((p) => {
  const rs = reviews.filter((r) => r.productId === p.id);
  const rating = rs.length ? Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10 : 0;
  return { ...p, rating, reviewCount: rs.length };
});

export {
  categories,
  makers,
  products,
  reviews,
  freelancers,
  pods,
  tasks,
  makerApplications,
  verificationDocuments,
  seedStarterKits,
  seedOrders,
  DEMO_CUSTOMER_ID,
  DEMO_CUSTOMER_EMAIL,
};
