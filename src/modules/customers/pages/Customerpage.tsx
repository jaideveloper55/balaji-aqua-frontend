import { useCallback, useState } from "react";
import { Button, Spin } from "antd";
import {
  HiOutlineUsers,
  HiOutlineUserAdd,
  HiOutlineDownload,
} from "react-icons/hi";
import { useQuery } from "@tanstack/react-query";

import CustomPageHeader from "../../../components/common/CustomPageHeader";
import CustomerList from "../components/Customerlist";
import CustomerDetail from "../components/Customerdetail";
import CustomerModal from "../components/Customermodal";
import CustomerExportDrawer from "../components/Customerexportdrawer";

import { getCustomerApi } from "../api/customers.api";
import type { Customer } from "../types/Customer";
import { useOrgConfig } from "../../../config/OrgThemeContext";

type CustomerView = { page: "list" } | { page: "detail"; customerId: string };

const INITIAL_VIEW: CustomerView = { page: "list" };

const CustomerPage = () => {
  const { theme } = useOrgConfig();

  const [view, setView] = useState<CustomerView>(INITIAL_VIEW);
  const [createOpen, setCreateOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [editCustomerId, setEditCustomerId] = useState<string | null>(null);
  const [selectedCustomers, setSelectedCustomers] = useState<Customer[]>([]);

  const goToList = useCallback(() => setView({ page: "list" }), []);

  const goToDetail = useCallback(
    (customerId: string) => setView({ page: "detail", customerId }),
    []
  );

  const { data: editCustomer, isLoading: isEditLoading } = useQuery({
    queryKey: ["getCustomer", { editCustomerId }],
    queryFn: () =>
      getCustomerApi(editCustomerId!).then((res) => res.data as Customer),
    enabled: !!editCustomerId,
    refetchOnWindowFocus: false,
  });

  const handleEdit = useCallback((id: string) => setEditCustomerId(id), []);

  const closeEditModal = useCallback(() => setEditCustomerId(null), []);

  const openCreate = useCallback(() => setCreateOpen(true), []);

  const closeCreate = useCallback(() => setCreateOpen(false), []);

  const handleCreateSuccess = useCallback(
    (id: string) => {
      setCreateOpen(false);
      goToDetail(id);
    },
    [goToDetail]
  );

  const handleEditSuccess = useCallback(
    (_id: string) => setEditCustomerId(null),
    []
  );

  return (
    <Spin spinning={isEditLoading}>
      <div className="flex flex-col gap-6">
        <CustomPageHeader
          icon={<HiOutlineUsers className="text-white" size={20} />}
          title="Customer Management"
          subtitle="Manage your customer base and accounts"
          iconBg={theme.activeBg}
          actions={
            view.page === "list" ? (
              <>
                <Button
                  icon={<HiOutlineDownload size={15} />}
                  onClick={() => setExportOpen(true)}
                  className="!rounded-xl !h-9"
                >
                  Export
                  {selectedCustomers.length > 0 && (
                    <span
                      className="ml-1.5 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: theme.primary,
                      }}
                    >
                      {selectedCustomers.length}
                    </span>
                  )}
                </Button>

                <Button
                  type="primary"
                  icon={<HiOutlineUserAdd size={15} />}
                  onClick={openCreate}
                  className="!rounded-xl !h-9 !font-semibold"
                  style={{
                    backgroundColor: theme.primary,
                    borderColor: theme.primary,
                    boxShadow: `0 4px 10px ${theme.primary}30`,
                  }}
                >
                  Add Customer
                </Button>
              </>
            ) : undefined
          }
        />

        {view.page === "list" && (
          <CustomerList
            onNavigateToDetail={goToDetail}
            onEditCustomer={handleEdit}
            onSelectionChange={setSelectedCustomers}
          />
        )}

        {view.page === "detail" && (
          <CustomerDetail
            customerId={view.customerId}
            onBack={goToList}
            onEdit={handleEdit}
          />
        )}

        <CustomerModal
          open={createOpen}
          onClose={closeCreate}
          onSuccess={handleCreateSuccess}
        />

        <CustomerModal
          open={!!editCustomerId && !!editCustomer}
          onClose={closeEditModal}
          customer={editCustomer}
          onSuccess={handleEditSuccess}
        />

        <CustomerExportDrawer
          open={exportOpen}
          onClose={() => {
            setExportOpen(false);
            setSelectedCustomers([]);
          }}
          selectedCustomers={selectedCustomers}
        />
      </div>
    </Spin>
  );
};

export default CustomerPage;
