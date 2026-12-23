import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
} from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
  HiOutlineBell,
  HiOutlineCube,
  HiOutlineDownload,
  HiOutlinePlus,
  HiOutlineSparkles,
  HiOutlineTag,
} from "react-icons/hi";
import { Button } from "antd";
import type { ExportableProduct } from "../utils/Productgenerators";
import type {
  ProductFilterFormValues,
  Product,
  ProductStatus,
} from "../types/Product";
import { PRODUCT_STAT_CONFIG } from "../constants/productConstants";
import ProductModal, { ProductModalMode } from "../components/ProductModal";
import AlertBanner, { type AlertBannerHandle } from "../components/alerts/AlertBanner";
import CustomTabs from "../../../components/common/CustomTabs";
import CategoryManager, {
  CategoryManagerHandle,
} from "../components/Categorymanager";
import DeleteConfirmModal from "../components/Deleteconfirmmodal";
import CustomStatCard from "../../../components/common/CustomStatCard";
import CustomPageHeader from "../../../components/common/CustomPageHeader";
import {
  errorNotification,
  successNotification,
} from "../../../components/common/Notification";
import {
  getProductsApi,
  getProductStatsApi,
  getProductAlertsApi,
  deleteProductApi,
  deleteProductsApi,
  updateProductApi,
  forceDeleteProductApi,
} from "../api/Products.api";
import ProductExportDrawer from "../components/Productexportdrawer";
import ProductTable from "../components/ProductTable";
import BomModal from "../components/BomModal";
import { useOrgConfig } from "../../../config/OrgThemeContext";

const FILTER_DEFAULTS: ProductFilterFormValues = {
  categoryFilter: "all",
  statusFilter: "all",
  dateRange: null,
};

type TabKey = "products" | "categories";

const TABS = [
  { key: "products", label: "Products", icon: <HiOutlineCube size={14} /> },
  { key: "categories", label: "Categories", icon: <HiOutlineTag size={14} /> },
];

const PAGE_SIZE = 10;

const ProductsPage = () => {
  const queryClient = useQueryClient();

  const { theme, gstRate, fixedProductGst } = useOrgConfig();

  const [search] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<ProductModalMode>("create");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>("products");
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const categoryManagerRef = useRef<CategoryManagerHandle>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [bomTarget, setBomTarget] = useState<Product | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteBlocked, setDeleteBlocked] = useState(false);

  const { watch } = useForm<ProductFilterFormValues>({
    defaultValues: FILTER_DEFAULTS,
  });

  const categoryFilter = watch("categoryFilter");
  const statusFilter = watch("statusFilter");
  const dateRange = watch("dateRange");

  const queryParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      categoryId:
        categoryFilter && categoryFilter !== "all" ? categoryFilter : undefined,
      status:
        statusFilter && statusFilter !== "all"
          ? (statusFilter as ProductStatus)
          : undefined,
      dateFrom: dateRange?.[0]?.format("YYYY-MM-DD"),
      dateTo: dateRange?.[1]?.format("YYYY-MM-DD"),
      page,
      pageSize,
      sortBy: "createdAt" as const,
      sortOrder: "desc" as const,
    }),
    [search, categoryFilter, statusFilter, dateRange, page, pageSize]
  );

  const { data: productsData, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["getProducts", queryParams],
    queryFn: () => getProductsApi(queryParams).then((res) => res.data),
    staleTime: 0,
  });

  const { data: statsData } = useQuery({
    queryKey: ["getProductStats"],
    queryFn: () => getProductStatsApi().then((res) => res.data),
    staleTime: 0,
  });

  const { data: alertsData } = useQuery({
    queryKey: ["getProductAlerts"],
    queryFn: () => getProductAlertsApi().then((res) => res.data),
    staleTime: 0,
  });

  const deleteMutation = useMutation({
    mutationKey: ["deleteProduct"],
    mutationFn: (id: string) => deleteProductApi(id).then((res) => res.data),
    onSuccess: () => {
      successNotification("Deleted", "Product removed");
      queryClient.invalidateQueries({ queryKey: ["getProducts"] });
      queryClient.invalidateQueries({ queryKey: ["getProductStats"] });
      queryClient.invalidateQueries({ queryKey: ["getProductAlerts"] });
      setDeleteTarget(null);
      setDeleteBlocked(false);
    },
    onError: (err: any) => {
      if (err?.statusCode === 409) setDeleteBlocked(true);
      errorNotification(
        "Delete Failed",
        err?.message ?? "Could not delete product"
      );
    },
  });

  const toggleSellableMutation = useMutation({
    mutationFn: ({ id, isSellable }: { id: string; isSellable: boolean }) =>
      updateProductApi(id, { isSellable }).then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["getProducts"] });
      queryClient.invalidateQueries({ queryKey: ["billing-pos-products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-stock"] });
      successNotification("Updated", "Sellable status changed");
    },
    onError: () => errorNotification("Error", "Could not update product"),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ProductStatus }) =>
      updateProductApi(id, { status }).then((r) => r.data),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["getProducts"] });
      queryClient.invalidateQueries({ queryKey: ["getProductStats"] });
      queryClient.invalidateQueries({ queryKey: ["billing-pos-products"] });
      successNotification(
        "Updated",
        vars.status === "INACTIVE"
          ? "Product deactivated — hidden from POS and billing"
          : "Product reactivated"
      );
    },
    onError: (err: any) =>
      errorNotification(
        "Failed",
        err?.response?.data?.message ?? "Could not change status"
      ),
  });

  const forceDeleteMutation = useMutation({
    mutationFn: (id: string) =>
      forceDeleteProductApi(id).then((res) => res.data),
    onSuccess: (data: any) => {
      const warning = data?.warning;
      successNotification(
        "Deleted",
        warning ? `Product deleted. ${warning}` : "Product permanently deleted"
      );
      queryClient.invalidateQueries({ queryKey: ["getProducts"] });
      queryClient.invalidateQueries({ queryKey: ["getProductStats"] });
      queryClient.invalidateQueries({ queryKey: ["getProductAlerts"] });
      queryClient.invalidateQueries({ queryKey: ["billing-pos-products"] });
      setDeleteTarget(null);
      setDeleteBlocked(false);
    },
    onError: (err: any) => {
      if (err?.statusCode === 409) {
        setDeleteBlocked(true);
        return;
      }
      errorNotification(
        "Delete Failed",
        err?.message ?? "Could not delete product"
      );
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationKey: ["deleteProducts"],
    mutationFn: (ids: string[]) =>
      deleteProductsApi(ids).then((res) => res.data),
    onSuccess: () => {
      successNotification(
        "Deleted",
        `${selectedRowKeys.length} products removed`
      );
      queryClient.invalidateQueries({ queryKey: ["getProducts"] });
      queryClient.invalidateQueries({ queryKey: ["getProductStats"] });
      setSelectedRowKeys([]);
      setBulkDeleteOpen(false);
    },
    onError: (err: any) =>
      errorNotification(
        "Bulk Delete Failed",
        err?.message ?? "Could not delete products"
      ),
  });

  const products: Product[] = useMemo(() => {
    const rows: Product[] = productsData?.data ?? [];
    return fixedProductGst ? rows.map(product => ({ ...product, gstRate })) : rows;
  }, [productsData, fixedProductGst, gstRate]);
  const totalProducts: number = productsData?.meta?.total ?? 0;
  const stats = statsData ?? {
    total: 0,
    active: 0,
    outOfStock: 0,
    lowStock: 0,
  };
  const alerts: any[] = Array.isArray(alertsData)
    ? alertsData
    : alertsData?.data ?? [];
  const visibleAlerts = alerts.filter(
    (a) => !dismissedAlerts.includes(a.productId)
  );

  const handleView = useCallback((product: Product) => {
    setActiveProduct(product);
    setModalMode("view");
    setModalOpen(true);
  }, []);

  const handleEdit = useCallback((product: Product) => {
    setActiveProduct(product);
    setModalMode("edit");
    setModalOpen(true);
  }, []);

  const handleOpenCreateProduct = useCallback(() => {
    setActiveProduct(null);
    setModalMode("create");
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setActiveProduct(null);
    setModalMode("create");
  }, []);

  const handleSwitchToEdit = useCallback(() => setModalMode("edit"), []);

  const handleDelete = useCallback((product: Product) => {
    setDeleteTarget(product);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;

    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
    } catch (err: any) {
      if (err?.statusCode === 409) {
        await forceDeleteMutation.mutateAsync(deleteTarget.id);
      }
    }
  }, [deleteTarget, deleteMutation, forceDeleteMutation]);

  const handleCloseDelete = useCallback(() => {
    setDeleteTarget(null);
    setDeleteBlocked(false);
  }, []);

  const handleConfirmBulkDelete = useCallback(async () => {
    await bulkDeleteMutation.mutateAsync(selectedRowKeys as string[]);
  }, [selectedRowKeys, bulkDeleteMutation]);

  const handleOpenCreateCategory = useCallback(() => {
    if (activeTab !== "categories") setActiveTab("categories");
    requestAnimationFrame(() => {
      categoryManagerRef.current?.openCreate();
    });
  }, [activeTab]);

  const handlePrimaryAdd = useCallback(() => {
    if (activeTab === "products") handleOpenCreateProduct();
    else handleOpenCreateCategory();
  }, [activeTab, handleOpenCreateProduct, handleOpenCreateCategory]);

  const handleDismissAlert = useCallback((productId: string) => {
    setDismissedAlerts((prev) => [...prev, productId]);
  }, []);

  const handleDismissAll = useCallback(() => {
    setDismissedAlerts(alerts.map((a) => a.productId));
  }, [alerts]);

  const alertBannerRef = useRef<AlertBannerHandle>(null);

  // Header "Alerts" button: bring back hidden alerts and open the panel.
  const handleShowAlerts = useCallback(() => {
    setDismissedAlerts([]);
    alertBannerRef.current?.open();
  }, []);

  const handleAlertRestock = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      if (product) handleEdit(product);
    },
    [products, handleEdit]
  );

  const handleAlertClick = useCallback(
    (productId: string) => {
      const product = products.find((p) => p.id === productId);
      if (product) handleView(product);
    },
    [products, handleView]
  );

  const handlePageChange = useCallback(
    (newPage: number, newPageSize: number) => {
      setPage(newPage);
      setPageSize(newPageSize);
    },
    []
  );

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, statusFilter, dateRange]);

  const [exportOpen, setExportOpen] = useState(false);

  const toExportable = useCallback(
    (): ExportableProduct[] =>
      products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        categoryName:
          (p as any).category?.name ?? (p as any).categoryName ?? "",
        categoryColor:
          (p as any).category?.color ?? (p as any).categoryColor ?? "",
        unit: p.unit,
        basePrice: p.basePrice,
        costPrice: p.costPrice,
        gstRate: p.gstRate,
        stock: p.stock,
        minStock: p.minStock,
        status: p.status,
        hsn: (p as any).hsn ?? "",
        createdAt: (p as any).createdAt,
      })),
    [products]
  );

  return (
    <div className="flex flex-col gap-6">
      <CustomPageHeader
        icon={<HiOutlineSparkles className="text-white" size={20} />}
        title="Product Management"
        subtitle="Manage products, categories, pricing & stock alerts"
        iconBg={theme.activeBg} // was "bg-blue-500"
        actions={
          <>
            <Button
              icon={<HiOutlineBell size={15} />}
              onClick={handleShowAlerts}
              disabled={alerts.length === 0}
              className="!rounded-xl !h-9"
            >
              Alerts{visibleAlerts.length ? ` (${visibleAlerts.length})` : ""}
            </Button>
            <Button
              icon={<HiOutlineDownload size={15} />}
              onClick={() => setExportOpen(true)}
              className="!rounded-xl !h-9"
            >
              Export
            </Button>
            <Button
              type="primary"
              icon={<HiOutlinePlus size={15} />}
              onClick={handlePrimaryAdd}
              // removed !bg-blue-600 and hover:!bg-blue-700
              className="!rounded-xl !h-9 !font-semibold"
              style={{ backgroundColor: theme.primary }}
            >
              {activeTab === "products" ? "Add Product" : "Add Category"}
            </Button>
          </>
        }
      />

      <AlertBanner
        ref={alertBannerRef}
        alerts={visibleAlerts}
        onDismiss={handleDismissAlert}
        onDismissAll={handleDismissAll}
        onAlertClick={handleAlertClick}
        onRestock={handleAlertRestock}
      />

      {activeTab === "products" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {PRODUCT_STAT_CONFIG.map((s) => {
            const valueMap: Record<string, number> = {
              total: stats.total,
              active: stats.active,
              outOfStock: stats.outOfStock,
              lowStock: stats.lowStock,
            };
            const value = valueMap[s.key] ?? 0;
            return (
              <CustomStatCard
                key={s.key}
                icon={s.icon}
                label={s.label}
                value={isLoadingProducts ? "—" : value}
                color={s.color}
                bg={s.bg}
                tooltip={s.tooltip}
                alert={s.alertWhenPositive && value > 0}
              />
            );
          })}
        </div>
      )}

      <div className="max-w-md">
        <CustomTabs
          items={TABS}
          activeKey={activeTab}
          onChange={(k) => setActiveTab(k as TabKey)}
          accentColor={theme.primary}
        />
      </div>

      {activeTab === "products" ? (
        <ProductTable
          products={products}
          totalProducts={totalProducts}
          isLoading={isLoadingProducts}
          page={page}
          pageSize={pageSize}
          selectedRowKeys={selectedRowKeys}
          onSelectionChange={setSelectedRowKeys}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onToggleSellable={(product, val) =>
            toggleSellableMutation.mutate({ id: product.id, isSellable: val })
          }
          onOpenBom={setBomTarget}
          onToggleStatus={(product) =>
            toggleStatusMutation.mutate({
              id: product.id,
              status: product.status === "INACTIVE" ? "ACTIVE" : "INACTIVE",
            })
          }
          onPageChange={handlePageChange}
        />
      ) : (
        <CategoryManager ref={categoryManagerRef} />
      )}

      <ProductModal
        open={modalOpen}
        onClose={handleCloseModal}
        onSuccess={handleCloseModal}
        mode={modalMode}
        editId={activeProduct?.id}
        onSwitchToEdit={handleSwitchToEdit}
        defaultValues={
          activeProduct
            ? {
                name: activeProduct.name,
                sku: activeProduct.sku,
                categoryId: activeProduct.categoryId,
                unit: activeProduct.unit,
                basePrice: String(activeProduct.basePrice),
                gstRate: activeProduct.gstRate,
                costPrice: String(activeProduct.costPrice),
                stock: String(activeProduct.stock),
                minStock: String(activeProduct.minStock),
                hsn: activeProduct.hsn || "",
                description: activeProduct.description || "",
              }
            : undefined
        }
      />

      <DeleteConfirmModal
        open={!!deleteTarget}
        onClose={handleCloseDelete}
        onConfirm={handleConfirmDelete}
        loading={deleteMutation.isPending || forceDeleteMutation.isPending}
        itemType="Product"
        itemName={deleteTarget?.name || ""}
        confirmLabel={
          deleteBlocked ? "Delete permanently anyway" : "Delete Product"
        }
        details={
          deleteTarget
            ? [
                { label: "SKU", value: deleteTarget.sku, mono: true },
                {
                  label: "Stock",
                  value: `${
                    deleteTarget.stock
                  } ${deleteTarget.unit.toLowerCase()}`,
                },
                {
                  label: "Price",
                  value: `₹${deleteTarget.basePrice}`,
                  mono: true,
                },
              ]
            : []
        }
        warningMessage={
          deleteBlocked
            ? "This product appears on existing invoices. Deleting it will " +
              "also delete those invoice line items — affected invoices will " +
              "keep their totals but show incomplete item lists. This cannot " +
              "be undone."
            : "This product will be permanently removed from your inventory."
        }
      />

      <DeleteConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleConfirmBulkDelete}
        loading={bulkDeleteMutation.isPending}
        itemType="Products"
        itemName={`${selectedRowKeys.length} selected products`}
        confirmLabel={`Delete ${selectedRowKeys.length} Products`}
        warningMessage={`All ${selectedRowKeys.length} selected products will be permanently removed from your inventory. This affects related sales records and analytics.`}
      />

      <BomModal
        open={!!bomTarget}
        onClose={() => setBomTarget(null)}
        product={bomTarget}
      />
      <ProductExportDrawer
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        products={toExportable()}
        productCount={totalProducts}
      />
    </div>
  );
};

export default ProductsPage;
