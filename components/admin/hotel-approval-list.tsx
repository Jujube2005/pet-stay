
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type PendingProperty = {
  property_id: string;
  property_name: string;
  description: string | null;
  address: string;
  province: string;
  district: string | null;
  created_at: string;
  owner: {
    full_name: string;
    phone: string | null;
  } | null;
};

type HotelApprovalListProps = {
  properties: PendingProperty[];
};

export function HotelApprovalList({
  properties,
}: HotelApprovalListProps) {
  const router = useRouter();

  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function updatePropertyStatus(
    propertyId: string,
    status: "Approved" | "Rejected",
  ) {
    setErrorMessage("");
    setSuccessMessage("");

    const propertyRemarks = remarks[propertyId]?.trim() ?? "";

    if (status === "Rejected" && !propertyRemarks) {
      setErrorMessage("Please provide a reason before rejecting this property.");
      return;
    }

    if (status === "Rejected") {
      const confirmed = window.confirm(
        "Are you sure you want to reject this property?",
      );

      if (!confirmed) {
        return;
      }
    }

    setLoadingId(propertyId);

    try {
      const response = await fetch("/api/admin/hotels", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          propertyId,
          status,
          remarks: propertyRemarks,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to update property status.",
        );
      }

      setSuccessMessage(result.message);
      setRemarks((previous) => {
        const updated = { ...previous };
        delete updated[propertyId];
        return updated;
      });

      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoadingId(null);
    }
  }

  if (properties.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
        <h3 className="text-lg font-medium text-gray-900">
          No Pending Properties
        </h3>

        <p className="mt-2 text-sm text-gray-500">
          There are currently no property registration requests to review.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          {successMessage}
        </div>
      )}

      {properties.map((property) => {
        const isLoading = loadingId === property.property_id;

        return (
          <article
            key={property.property_id}
            className="rounded-xl border border-gray-200 bg-white p-5"
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {property.property_name}
                  </h3>

                  <p className="mt-1 text-sm text-gray-500">
                    Submitted on{" "}
                    {new Date(property.created_at).toLocaleDateString(
                      "en-US",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      },
                    )}
                  </p>
                </div>

                <span className="w-fit rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-800">
                  Pending
                </span>
              </div>

              {property.description && (
                <p className="text-sm leading-6 text-gray-700">
                  {property.description}
                </p>
              )}

              <div className="grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    Address
                  </p>

                  <p className="mt-1 text-sm text-gray-800">
                    {property.address}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    District / Province
                  </p>

                  <p className="mt-1 text-sm text-gray-800">
                    {[property.district, property.province]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    Property Owner
                  </p>

                  <p className="mt-1 text-sm text-gray-800">
                    {property.owner?.full_name ?? "Unknown"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase text-gray-500">
                    Contact Number
                  </p>

                  <p className="mt-1 text-sm text-gray-800">
                    {property.owner?.phone ?? "Not provided"}
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor={`remarks-${property.property_id}`}
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Review Remarks
                </label>

                <textarea
                  id={`remarks-${property.property_id}`}
                  value={remarks[property.property_id] ?? ""}
                  onChange={(event) =>
                    setRemarks((previous) => ({
                      ...previous,
                      [property.property_id]: event.target.value,
                    }))
                  }
                  maxLength={1000}
                  rows={3}
                  placeholder="Enter remarks. Required when rejecting a property."
                  disabled={isLoading}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {(remarks[property.property_id] ?? "").length}/1000
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() =>
                    updatePropertyStatus(property.property_id, "Rejected")
                  }
                  disabled={isLoading}
                  className="rounded-lg border border-red-300 px-5 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? "Processing..." : "Reject"}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updatePropertyStatus(property.property_id, "Approved")
                  }
                  disabled={isLoading}
                  className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? "Processing..." : "Approve"}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
