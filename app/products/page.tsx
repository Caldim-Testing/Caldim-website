"use client";

import React, { useState, useEffect } from "react";
import { Footer } from "@/components/layout/Footer";
import { ProductsHero } from "@/components/products/ProductsHero";
import { ProcessAutomationAgents } from "@/components/sections/ProcessAutomationAgents";
import { LetsGetInTouch } from "@/components/sections/LetsGetInTouch";
import { ProductShowcaseStage, ProductItem } from "@/components/products/ProductShowcaseStage";
import staticProducts from "@/data/products.json";

const filterPublicProducts = (items: ProductItem[]): ProductItem[] =>
  items.filter((item) => !item.hidden && item.id !== "caltrack");

const PUBLIC_STATIC_PRODUCTS = filterPublicProducts(staticProducts as ProductItem[]);

export default function ProductsPage() {
  const [productsList, setProductsList] = useState<ProductItem[]>(PUBLIC_STATIC_PRODUCTS);

  // Sync initial product from URL search params (e.g. ?product=calbuy) and scroll to its stage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const paramId = params.get("product") || params.get("id");
      if (paramId && PUBLIC_STATIC_PRODUCTS.some((p) => p.id === paramId)) {
        setTimeout(() => {
          const target = document.getElementById(`stage-${paramId}`);
          if (target) {
            const totalOffset = 136;
            const bodyRect = document.body.getBoundingClientRect().top;
            const elementRect = target.getBoundingClientRect().top;
            const elementPosition = elementRect - bodyRect;
            window.scrollTo({
              top: elementPosition - totalOffset,
              behavior: "smooth",
            });
          }
        }, 500);
      }
    }
  }, []);

  // Fetch latest products from dynamic API if available, preserving 11 verified public products
  useEffect(() => {
    fetch("/api/admin/products")
      .then((res) => {
        if (res.ok) return res.json();
      })
      .then((data) => {
        if (data && Array.isArray(data)) {
          const publicItems = filterPublicProducts(data as ProductItem[]);
          if (publicItems.length >= 11) {
            setProductsList(publicItems);
          }
        }
      })
      .catch((err) => console.error("Error refreshing products list:", err));
  }, []);

  return (
    <main id="main-content" className="relative overflow-x-clip bg-white">
        {/* ── 1. PRODUCTS HERO SECTION (Intelligent Software Ecosystem) ── */}
        <ProductsHero />

        {/* ── 2. IMMERSIVE CINEMATIC PRODUCT SHOWCASE ──
            Repeating Sequence after Stage 01: 2 WHITE stages (2nd pinned) + 1 DARK BUTTERFLY rising stage,
            followed by the next WHITE stage tucked -34px under the dark butterfly bottom notch.
        */}
        {(() => {
          const tripletCount = Math.ceil(Math.max(0, productsList.length - 1) / 3);
          const standaloneZ = 14 + tripletCount * 6 + 2;

          return (
            <div id="cinematic-showcase" className="relative w-full">
              {/* ── STAGE 01: Standalone White Rectangular — Directly Below Navbar ── */}
              {productsList[0] && (
                <div
                  id={`stage-wrapper-${productsList[0].id}`}
                  style={{ position: "relative", zIndex: standaloneZ }}
                >
                  <ProductShowcaseStage
                    product={productsList[0]}
                    index={0}
                    totalProducts={productsList.length}
                    stageRole="standalone"
                    hasSculptedTop={false}
                    hasSculptedBottom={false}
                    themeOverride="light"
                  />
                </div>
              )}

              {/* ── REPEATING TRIPLETS: (Pinned White -> Rising Dark Butterfly) + Tucked White ── */}
              {Array.from({ length: tripletCount }, (_, tripletIdx) => {
                const pinnedIdx = 1 + tripletIdx * 3;
                const darkIdx = pinnedIdx + 1;
                const tuckedIdx = pinnedIdx + 2;

                const pinnedProduct = productsList[pinnedIdx];
                const darkProduct = productsList[darkIdx];
                const tuckedProduct = productsList[tuckedIdx];

                const pairZ = 14 + (tripletCount - tripletIdx) * 6;
                const tuckedZ = pairZ - 3;

                return (
                  <React.Fragment key={pinnedProduct.id}>
                    {pinnedProduct && darkProduct ? (
                      <div
                        id={`pair-${pinnedProduct.id}-${darkProduct.id}`}
                        className="stage-pair-container product-pair-container"
                        style={{ position: "relative", zIndex: pairZ }}
                      >
                        <div className="stage-pinned-track product-pinned-track">
                          <ProductShowcaseStage
                            product={pinnedProduct}
                            index={pinnedIdx}
                            totalProducts={productsList.length}
                            stageRole="pinned-white"
                            hasSculptedTop={false}
                            hasSculptedBottom={false}
                            themeOverride="light"
                          />
                        </div>
                        <ProductShowcaseStage
                          product={darkProduct}
                          index={darkIdx}
                          totalProducts={productsList.length}
                          stageRole="rising-dark"
                          hasSculptedTop={true}
                          hasSculptedBottom={true}
                          themeOverride="dark"
                        />
                      </div>
                    ) : (
                      pinnedProduct && (
                        <div
                          id={`stage-wrapper-${pinnedProduct.id}`}
                          style={{ position: "relative", zIndex: pairZ, marginTop: "0" }}
                        >
                          <ProductShowcaseStage
                            product={pinnedProduct}
                            index={pinnedIdx}
                            totalProducts={productsList.length}
                            stageRole="white-normal"
                            hasSculptedTop={false}
                            hasSculptedBottom={false}
                            themeOverride="light"
                          />
                        </div>
                      )
                    )}

                    {tuckedProduct && (
                      <div
                        id={`stage-wrapper-${tuckedProduct.id}`}
                        style={{ position: "relative", zIndex: tuckedZ, marginTop: "-34px" }}
                      >
                        <ProductShowcaseStage
                          product={tuckedProduct}
                          index={tuckedIdx}
                          totalProducts={productsList.length}
                          stageRole="white-normal"
                          hasSculptedTop={false}
                          hasSculptedBottom={false}
                          themeOverride="light"
                        />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          );
        })()}

        {/* ── 3. AI AUTOMATION WORKSPACE (Hero & Interactive Simulators) ── */}
        <section id="ai-automation-workspace" className="relative bg-white z-10">
          <ProcessAutomationAgents />
        </section>

        {/* ── 4. OVERLAPPING FOOTER REVEAL (Exact Master Homepage & Services Pattern) ── */}
        <div id="products-footer-container" className="stage-footer-container relative" style={{ zIndex: 4, background: "linear-gradient(105deg, #CFD9EE 0%, #DED9EB 52%, #F0D9D0 100%)" }}>
          <div className="stage-footer-pinned-track">
            <LetsGetInTouch className="stage-pinned-white" />
          </div>
          {/* ── SHARED MASTER GLOBAL FOOTER (Rising Stage with Sculpted Cloud Boundary) ── */}
          <Footer className="stage-footer-rising" />
        </div>

      </main>
  );
}
