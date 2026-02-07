import { getProducts } from "@/lib/shopify";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const products = await getProducts({ first: 50 });
    return NextResponse.json(products);
  } catch (error) {
    console.error("Error fetching products from Shopify:", error);
    return NextResponse.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}
