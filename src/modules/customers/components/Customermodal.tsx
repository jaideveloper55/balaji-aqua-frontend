import React, { useState, useCallback, useEffect } from "react";
import { Button, Steps } from "antd";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  HiOutlineUser,
  HiOutlineTruck,
  HiOutlineCheckCircle,
  HiOutlineArrowRight,
  HiOutlineArrowLeft,
  HiOutlineLocationMarker,
  HiOutlineUserAdd,
  HiOutlinePencilAlt,
} from "react-icons/hi";
import CustomModal from "../../../components/common/CustomModal";
import CustomInput from "../../../components/common/CustomInput";
import CustomSelect from "../../../components/common/CustomSelect";
import { createCustomerApi, updateCustomerApi } from "../api/customers.api";
import type {
  Customer,
  CustomerFormValues,
  CustomerType,
  DeliveryFrequency,
  PaymentMode,
  UpdateCustomerRequest,
} from "../types/Customer";
import {
  errorNotification,
  successNotification,
} from "../../../components/common/Notification";
import CustomTextArea from "../../../components/common/Customtextarea";
import { useOrgConfig } from "../../../config/OrgThemeContext";
import {
  GSTIN_ERROR_MESSAGE,
  GSTIN_PATTERN,
} from "../constants/customerConstants";

const TYPE_OPTS: { value: CustomerType; label: string }[] = [
  { value: "RESIDENTIAL", label: "Residential" },
  { value: "COMMERCIAL", label: "Commercial" },
  { value: "INDUSTRIAL", label: "Industrial" },
];

const FREQ_OPTS: { value: DeliveryFrequency; label: string }[] = [
  { value: "DAILY", label: "Daily" },
  { value: "ALTERNATE", label: "Alternate Days" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "ON_DEMAND", label: "On Demand" },
];

const PAY_OPTS: { value: PaymentMode; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CREDIT", label: "Credit" },
];

const STEPS = [
  { title: "Basic Info", icon: <HiOutlineUser size={14} /> },
  { title: "Delivery", icon: <HiOutlineTruck size={14} /> },
  { title: "Address", icon: <HiOutlineLocationMarker size={14} /> },
];

interface CustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (id: string) => void;
  customer?: Customer;
}

const CustomerModal: React.FC<CustomerModalProps> = ({
  open,
  onClose,
  onSuccess,
  customer,
}) => {
  const isEditMode = !!customer;
  const savedBalance = Number(customer?.outstandingBalance ?? 0);
  const { theme } = useOrgConfig();
  const [step, setStep] = useState(0);
  const [success, setSuccess] = useState(false);
  const [savedName, setSavedName] = useState("");

  const queryClient = useQueryClient();

  const createCustomer = useMutation({
    mutationKey: ["createCustomer"],
    mutationFn: (data: CustomerFormValues) => createCustomerApi(data),
    onSuccess: (response) => {
      successNotification(
        "Success",
        response.data.message ?? "Customer created successfully"
      );
      // Refresh the customer table and stats card
      queryClient.invalidateQueries({ queryKey: ["getCustomers"] });
      queryClient.invalidateQueries({ queryKey: ["getCustomerStats"] });
    },
    onError: (error: any) => {
      errorNotification("Error", error.message ?? "Could not create customer");
    },
  });

  const updateCustomer = useMutation({
    mutationKey: ["updateCustomer"],
    mutationFn: ({ id, data }: { id: string; data: UpdateCustomerRequest }) =>
      updateCustomerApi(id, data),
    onSuccess: (response) => {
      successNotification(
        "Success",
        response.data.message ?? "Customer updated successfully"
      );
      // Refresh the customer table, stats, detail page, and single customer cache
      queryClient.invalidateQueries({ queryKey: ["getCustomers"] });
      queryClient.invalidateQueries({ queryKey: ["getCustomerStats"] });
      queryClient.invalidateQueries({ queryKey: ["getCustomer"] });
      queryClient.invalidateQueries({ queryKey: ["getCustomerDetail"] });
    },
    onError: (error: any) => {
      errorNotification("Error", error.message ?? "Could not update customer");
    },
  });

  const isSaving = createCustomer.isPending || updateCustomer.isPending;

  const {
    control,
    handleSubmit,
    trigger,
    reset,
    watch,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      gstNumber: "",
      type: "RESIDENTIAL",
      deliveryFrequency: "DAILY",
      paymentMode: "CASH",
      outstandingBalance: 0,
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "Tamil Nadu",
      pincode: "",
      landmark: "",
      notes: "",
    },
    mode: "onChange",
  });

  const watchedName = watch("name");

  useEffect(() => {
    if (customer && open) {
      const c = customer as any;
      reset({
        name: c.name ?? "",
        phone: c.phone ?? "",
        email: c.email ?? "",
        gstNumber: c.gstNumber ?? "",
        type: c.type ?? "RESIDENTIAL",
        deliveryFrequency: c.deliveryFrequency ?? "DAILY",
        paymentMode: c.paymentMode ?? "CASH",
        outstandingBalance: Number(c.outstandingBalance ?? 0),
        addressLine1: c.addressLine1 ?? "",
        addressLine2: c.addressLine2 ?? "",
        city: c.city ?? "",
        state: c.state ?? "Tamil Nadu",
        pincode: c.pincode ?? "",
        landmark: c.landmark ?? "",
        notes: c.notes ?? "",
      });
      setStep(0);
    }
  }, [customer, open, reset]);

  const STEP_FIELDS: (keyof CustomerFormValues)[][] = [
    ["name", "phone", "email", "gstNumber", "type"],
    ["deliveryFrequency", "paymentMode", "outstandingBalance", "notes"],
    ["addressLine1", "addressLine2", "city", "state", "pincode", "landmark"],
  ];

  const handleNext = useCallback(async () => {
    const valid = await trigger(STEP_FIELDS[step]);
    if (valid) setStep((s) => Math.min(s + 1, 2));
  }, [step, trigger]);

  const handleBack = () => setStep((s) => Math.max(s - 1, 0));

  const onSubmit = useCallback(
    (data: CustomerFormValues) => {
      const { gstNumber: rawGstNumber, ...rest } = data;
      const gstNumber = rawGstNumber?.trim().toUpperCase() || null;
      const initialGstNumber =
        customer?.gstNumber?.trim().toUpperCase() || null;
      const payload: CustomerFormValues = {
        ...rest,
        outstandingBalance: Number(data.outstandingBalance ?? 0),
        email: data.email?.trim() || undefined,
        addressLine2: data.addressLine2?.trim() || undefined,
        landmark: data.landmark?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
        ...(isEditMode
          ? gstNumber !== initialGstNumber
            ? { gstNumber }
            : {}
          : gstNumber
          ? { gstNumber }
          : {}),
      };

      if (isEditMode && customer) {
        // Bills and payments change the due, so send it only if it was edited.
        const { outstandingBalance, ...changes } = payload;
        const updates: UpdateCustomerRequest =
          outstandingBalance === savedBalance
            ? changes
            : { ...changes, outstandingBalance };
        updateCustomer.mutate(
          { id: customer.id, data: updates },
          {
            onSuccess: (response) => {
              setSavedName(response.data.name);
              setSuccess(true);
              setTimeout(() => {
                onSuccess?.(response.data.id);
              }, 1500);
            },
          }
        );
      } else {
        createCustomer.mutate(payload, {
          onSuccess: (response) => {
            setSavedName(response.data.name);
            setSuccess(true);
            setTimeout(() => {
              onSuccess?.(response.data.id);
            }, 1500);
          },
        });
      }
    },
    [createCustomer, updateCustomer, onSuccess, isEditMode, customer, savedBalance]
  );

  const handleFinalSubmit = useCallback(async () => {
    const valid = await trigger(STEP_FIELDS[2]);
    if (valid) handleSubmit(onSubmit)();
  }, [trigger, handleSubmit, onSubmit]);

  const handleClose = () => {
    setStep(0);
    setSuccess(false);
    setSavedName("");
    reset();
    onClose();
  };

  if (success) {
    return (
      <CustomModal
        open={open}
        onClose={handleClose}
        title={isEditMode ? "Customer Updated!" : "Customer Created!"}
        subtitle={`${savedName} has been ${
          isEditMode ? "updated" : "added"
        } successfully`}
        icon={<HiOutlineCheckCircle size={20} />}
        iconTone="green"
        size="md"
        showCloseButton={false}
      >
        <div className="flex flex-col items-center justify-center py-8 gap-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-emerald-200 animate-ping opacity-75" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-200">
              <HiOutlineCheckCircle size={40} className="text-white" />
            </div>
          </div>
          <p className="text-[11px] text-slate-400 animate-pulse">
            {isEditMode ? "Closing..." : "Redirecting to details..."}
          </p>
        </div>
      </CustomModal>
    );
  }

  const footer = (
    <div className="flex items-center justify-between">
      <div>
        {step > 0 && (
          <Button
            size="large"
            icon={<HiOutlineArrowLeft size={14} />}
            onClick={handleBack}
            disabled={isSaving}
            className="!rounded-xl"
          >
            Back
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[11px] text-slate-400 mr-2">
          Step {step + 1} of 3
        </span>
        {step < 2 ? (
          <Button
            type="primary"
            size="large"
            onClick={handleNext}
            className="!flex !items-center !gap-1 !rounded-xl !font-semibold"
            style={{
              backgroundColor: theme.primary,
              borderColor: theme.primary,
            }}
          >
            Next <HiOutlineArrowRight size={14} />
          </Button>
        ) : (
          <Button
            type="primary"
            size="large"
            loading={isSaving}
            onClick={handleFinalSubmit}
            className="!flex !items-center !gap-1 !rounded-xl !font-semibold"
            style={{
              backgroundColor: theme.primary,
              borderColor: theme.primary,
              boxShadow: `0 4px 10px ${theme.primary}30`,
            }}
          >
            <HiOutlineCheckCircle size={15} />
            {isEditMode ? "Save Changes" : "Create Customer"}
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <CustomModal
      open={open}
      onClose={handleClose}
      title={isEditMode ? "Edit Customer" : "New Customer"}
      subtitle={
        isEditMode
          ? `Updating ${customer?.name}`
          : watchedName
          ? `Adding ${watchedName}`
          : "Fill in the details to add a new customer"
      }
      icon={
        isEditMode ? (
          <HiOutlinePencilAlt size={20} />
        ) : (
          <HiOutlineUserAdd size={20} />
        )
      }
      iconTone="blue"
      size="2xl"
      footer={footer}
      closeOnOverlayClick={!isSaving}
      closeOnEsc={!isSaving}
    >
      {/* Steps indicator */}
      <div
        className="mb-6"
        style={
          {
            "--ant-color-primary": theme.primary,
            "--ant-color-primary-hover": theme.primaryHover,
          } as React.CSSProperties
        }
      >
        <Steps
          current={step}
          size="small"
          items={STEPS.map((s) => ({
            title: <span className="text-[11px] font-semibold">{s.title}</span>,
            icon: <span className="text-sm">{s.icon}</span>,
          }))}
        />
      </div>

      <form onSubmit={(e) => e.preventDefault()}>
        <div className="">
          {/* ─── STEP 0: Basic Info ─────────────────────────────────────── */}
          {step === 0 && (
            <div className="flex flex-col gap-4 animate-[fadeIn_0.2s_ease]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomInput
                  name="name"
                  control={control}
                  label="Customer Name"
                  placeholder="Enter full name"
                  errors={errors}
                  isrequired
                  autoFocus
                  rules={{ required: "Name is required" }}
                />
                <CustomInput
                  name="phone"
                  control={control}
                  label="Phone Number"
                  placeholder="+91 98765 43210"
                  errors={errors}
                  isrequired
                  rules={{
                    required: "Phone is required",
                    pattern: {
                      value: /^[+]?[\d\s-]{10,15}$/,
                      message: "Invalid phone",
                    },
                  }}
                />
              </div>
              <div className="grid grid-cols-1 items-center sm:grid-cols-2 gap-4">
                <CustomInput
                  name="email"
                  control={control}
                  label="Email"
                  type="email"
                  placeholder="email@example.com"
                  iconType="mail"
                  errors={errors}
                  rules={{
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Invalid email",
                    },
                  }}
                />
                <CustomSelect
                  name="type"
                  control={control}
                  label="Customer Type"
                  placeholder="Select type"
                  errors={errors}
                  isrequired
                  options={TYPE_OPTS}
                  rules={{ required: "Required" }}
                />
                <CustomInput
                  name="gstNumber"
                  control={control}
                  label="GST Number (optional)"
                  placeholder="33AABCU9603R1ZX"
                  errors={errors}
                  transformValue={(value) => value.toUpperCase()}
                  rules={{
                    validate: (value: string) => {
                      const gstNumber = value?.trim().toUpperCase();
                      return (
                        !gstNumber ||
                        GSTIN_PATTERN.test(gstNumber) ||
                        GSTIN_ERROR_MESSAGE
                      );
                    },
                  }}
                />
              </div>
            </div>
          )}

          {/* ─── STEP 1: Delivery ───────────────────────────────────────── */}
          {step === 1 && (
            <div className="flex flex-col gap-4 animate-[fadeIn_0.2s_ease]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CustomSelect
                  name="deliveryFrequency"
                  control={control}
                  label="Delivery Frequency"
                  placeholder="Select frequency"
                  errors={errors}
                  isrequired
                  options={FREQ_OPTS}
                  rules={{ required: "Required" }}
                />
                <CustomSelect
                  name="paymentMode"
                  control={control}
                  label="Payment Mode"
                  placeholder="Select payment mode"
                  errors={errors}
                  isrequired
                  options={PAY_OPTS}
                  rules={{ required: "Required" }}
                />
              </div>

              {/* Opening Balance */}
              <div className="flex flex-col gap-0">
                <CustomInput
                  name="outstandingBalance"
                  control={control}
                  label={isEditMode ? "Current Due (₹)" : "Opening Balance (₹)"}
                  placeholder="0"
                  errors={errors}
                  numbersOnly
                  rules={{
                    validate: (v: any) =>
                      // A customer in credit has a negative balance: allow it unchanged
                      (isEditMode && Number(v) === savedBalance) ||
                      v === "" ||
                      v === undefined ||
                      (!isNaN(Number(v)) && Number(v) >= 0) ||
                      "Must be a positive number",
                  }}
                />
                <span className="text-[10px] text-slate-400 mt-0.5 ml-0.5">
                  {isEditMode
                    ? "Can only be changed before the first bill or payment"
                    : "Leave 0 if customer has no pending dues"}
                </span>
              </div>
              {/* Notes */}
              <CustomTextArea
                name="notes"
                control={control}
                label="Notes"
                placeholder="Any special delivery instructions..."
                rows={4}
                maxLength={300}
                showCount
                errors={errors}
              />
            </div>
          )}

          {/* ─── STEP 2: Address ────────────────────────────────────────── */}
          {step === 2 && (
            <div className="flex flex-col gap-4 animate-[fadeIn_0.2s_ease]">
              <CustomInput
                name="addressLine1"
                control={control}
                label="Address Line 1"
                placeholder="Street, building, door no."
                errors={errors}
                isrequired
                autoFocus
                rules={{ required: "Address is required" }}
              />
              <CustomInput
                name="addressLine2"
                control={control}
                label="Address Line 2"
                placeholder="Area, locality (optional)"
                errors={errors}
              />
              <div className="grid grid-cols-2 gap-4">
                <CustomInput
                  name="city"
                  control={control}
                  label="City"
                  placeholder="Chennai"
                  errors={errors}
                  isrequired
                  rules={{ required: "City is required" }}
                />
                <CustomInput
                  name="state"
                  control={control}
                  label="State"
                  placeholder="Tamil Nadu"
                  errors={errors}
                  isrequired
                  rules={{ required: "State is required" }}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <CustomInput
                  name="pincode"
                  control={control}
                  label="Pincode"
                  placeholder="600001"
                  errors={errors}
                  isrequired
                  rules={{
                    required: "Pincode is required",
                    pattern: {
                      value: /^\d{6}$/,
                      message: "Must be 6 digits",
                    },
                  }}
                />
                <CustomInput
                  name="landmark"
                  control={control}
                  label="Landmark"
                  placeholder="Near..."
                  errors={errors}
                />
              </div>
            </div>
          )}
        </div>
      </form>
    </CustomModal>
  );
};

export default CustomerModal;
