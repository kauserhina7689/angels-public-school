import { FeePaymentModel } from "@/server/DB/models/FeePayment";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function voidFeeTransactionService(
  paymentId: string,
  reason: string
) {
  const payment = await FeePaymentModel.findById(paymentId);
  if (!payment) {
    throw new AppError("Payment transaction not found", HttpStatus.NOT_FOUND);
  }

  if (payment.status === "void") {
    throw new AppError("This transaction has already been voided", HttpStatus.BAD_REQUEST);
  }

  payment.status = "void";
  payment.voidReason = reason;
  await payment.save();

  return payment;
}
