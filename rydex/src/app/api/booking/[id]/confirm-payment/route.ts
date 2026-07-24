import connectDb from "@/lib/db";
import Booking from "@/models/booking.model";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  await connectDb();
  const id = (await context.params).id;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { method } = await req.json();

  if (method !== "cash") {
    return NextResponse.json(
      { message: "Invalid payment method for offline confirm-payment" },
      { status: 400 }
    );
  }

  const booking = await Booking.findById(id);

  if (!booking) {
    return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  }

  if (booking.user.toString() !== session.user.id) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  if (booking.status !== "awaiting_payment") {
    return NextResponse.json({ message: "Invalid booking status" }, { status: 400 });
  }

  booking.status = "confirmed";
  booking.paymentStatus = "cash";
  booking.paymentDeadline = undefined;

  await booking.save();

  return NextResponse.json({ success: true });
}