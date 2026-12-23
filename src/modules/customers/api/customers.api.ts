import authAxios from "../../../lib/axios";
import type {
  Customer,
  CustomerListResponse,
  CustomerQuery,
  CreateCustomerRequest,
  UpdateCustomerRequest,
} from "../types/Customer";

// GET /customers — paginated + filtered list
export const getCustomersApi = (query: CustomerQuery = {}) => {
  return authAxios.get("/customers", { params: query });
};

// The backend rejects /customers requests with a limit above 100 (400).
const MAX_CUSTOMERS_PER_PAGE = 100;

// GET /customers — walks every page and returns the full list (for exports)
export const getAllCustomersApi = async (
  query: Omit<CustomerQuery, "page" | "limit"> = {}
): Promise<Customer[]> => {
  const customers: Customer[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage) {
    const { data: res } = await authAxios.get<CustomerListResponse>(
      "/customers",
      { params: { ...query, page, limit: MAX_CUSTOMERS_PER_PAGE } }
    );
    customers.push(...res.data);
    hasNextPage = res.pagination.hasNextPage;
    page += 1;
  }

  return customers;
};

// GET /customers/:id — basic info
export const getCustomerApi = (id: string) => {
  return authAxios.get(`/customers/${id}`);
};

// GET /customers/:id/detail — full info with summary cards
export const getCustomerDetailApi = (id: string) => {
  return authAxios.get(`/customers/${id}/detail`);
};

// GET /customers/stats — high-level stats
export const getCustomerStatsApi = () => {
  return authAxios.get("/customers/stats");
};

// POST /customers
export const createCustomerApi = (data: CreateCustomerRequest) => {
  return authAxios.post("/customers", data);
};

// PATCH /customers/:id
export const updateCustomerApi = (id: string, data: UpdateCustomerRequest) => {
  return authAxios.patch(`/customers/${id}`, data);
};

// DELETE /customers/:id
export const removeCustomerApi = (id: string) => {
  return authAxios.delete(`/customers/${id}`);
};
