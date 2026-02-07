"use client";

import { useEffect, useState } from "react";
import { CourseCard, type CourseData } from "@/components/course-card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { createCheckoutUrl } from "@/app/actions/checkout";
import { Loader2 } from "lucide-react";

interface ShopifyVariant {
  id: string;
  title: string;
  price: {
    amount: string;
    currencyCode: string;
  };
  availableForSale: boolean;
  quantityAvailable: number | null;
}

interface ShopifyProduct {
  id: string;
  title: string;
  description: string;
  handle: string;
  variants: ShopifyVariant[];
  priceRange: {
    minVariantPrice: {
      amount: string;
      currencyCode: string;
    };
  };
  metafield?: {
    value: string;
  } | null;
}

// Function to parse course date from Shopify metafield or title
function parseCourseData(product: ShopifyProduct, variant: ShopifyVariant, index: number): CourseData {
  let date = "Datum volgt";
  
  // First try to get date from metafield (custom.cursusdatum)
  if (product.metafield?.value) {
    const metafieldDate = new Date(product.metafield.value);
    if (!isNaN(metafieldDate.getTime())) {
      const day = metafieldDate.getDate();
      const months = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
      const month = months[metafieldDate.getMonth()];
      date = `${day} ${month}`;
    }
  } else {
    // Fallback: try to extract date from title
    const title = variant.title !== "Default Title" ? variant.title : product.title;
    const dateMatch = title.match(/(\d{1,2})\s*(januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december|jan|feb|mrt|apr|jun|jul|aug|sep|okt|nov|dec)/i);
    
    if (dateMatch) {
      const day = dateMatch[1];
      const monthFull = dateMatch[2].toLowerCase();
      const monthMap: Record<string, string> = {
        januari: "jan", februari: "feb", maart: "mrt", april: "apr", mei: "mei", juni: "jun",
        juli: "jul", augustus: "aug", september: "sep", oktober: "okt", november: "nov", december: "dec",
        jan: "jan", feb: "feb", mrt: "mrt", apr: "apr", jun: "jun",
        jul: "jul", aug: "aug", sep: "sep", okt: "okt", nov: "nov", dec: "dec"
      };
      date = `${day} ${monthMap[monthFull] || monthFull}`;
    }
  }
  
  // Use inventory data from Shopify if available
  const totalSpots = 12;
  const availableSpots = variant.quantityAvailable != null 
    ? Math.min(variant.quantityAvailable, totalSpots) 
    : (variant.availableForSale ? 8 : 0);
  
  return {
    id: variant.id,
    variantId: variant.id,
    date: date,
    dayOfWeek: "Vrijdag, 09:00 - 17:00",
    location: "Naaldwijk",
    address: "Opstalweg 21a, 2671 LX Naaldwijk",
    totalSpots: totalSpots,
    availableSpots: availableSpots,
    price: Math.round(parseFloat(variant.price.amount)),
    isPopular: index === 0,
  };
}

export function CoursesSection() {
  const [courses, setCourses] = useState<CourseData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchCourses() {
      try {
        const response = await fetch("/api/products");
        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }
        const products: ShopifyProduct[] = await response.json();
        
        // Convert Shopify products to course data
        const courseData: CourseData[] = [];
        let index = 0;
        products.forEach((product) => {
          product.variants.forEach((variant) => {
            courseData.push(parseCourseData(product, variant, index));
            index++;
          });
        });
        
        setCourses(courseData);
      } catch (err) {
        console.error("Error fetching courses:", err);
        setError("Kon cursussen niet laden. Probeer het later opnieuw.");
      } finally {
        setIsLoading(false);
      }
    }
    
    fetchCourses();
  }, []);

  // Handler for Shopify checkout redirect
  const handleEnroll = async (variantId: string, quantity: number) => {
    const checkoutUrl = await createCheckoutUrl(variantId, quantity);
    if (checkoutUrl) {
      window.location.href = checkoutUrl;
    } else {
      alert("Er ging iets mis bij het aanmaken van de checkout. Probeer het opnieuw.");
    }
  };

  return (
    <section id="cursussen" className="py-24 md:py-32 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <Badge variant="secondary" className="mb-4 px-4 py-1.5 text-sm bg-background text-muted-foreground">
            Cursusdata
          </Badge>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-navy tracking-tight text-balance">
            Kies jouw cursusdag
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Selecteer een datum en locatie die het beste bij je past. 
            Alle cursussen zijn inclusief lunch en lesmateriaal.
          </p>
        </motion.div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-orange" />
            <span className="ml-3 text-muted-foreground">Cursussen laden...</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <p className="text-destructive">{error}</p>
          </div>
        )}

        {/* Course List */}
        {!isLoading && !error && courses.length > 0 && (
          <div className="space-y-4">
            {courses.map((course) => (
              <CourseCard 
                key={course.id} 
                course={course} 
                onEnroll={handleEnroll}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && courses.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Momenteel zijn er geen cursussen beschikbaar.</p>
          </div>
        )}

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-8 text-center text-sm text-muted-foreground"
        >
          Andere datum nodig?{" "}
          <a href="/contact" className="text-orange hover:underline font-medium">
            Neem contact op
          </a>{" "}
          voor maatwerk oplossingen.
        </motion.p>
      </div>
    </section>
  );
}
