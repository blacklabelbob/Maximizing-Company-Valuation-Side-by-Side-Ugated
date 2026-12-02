/*
 * valuation-model.js
 * Shared by the gated and ungated "Same Revenue. Different Value." pages.
 * This one file holds every number and rule that drives the output.
 * Edit here, copy to both repositories, and both pages change.
 *
 * WHAT IT DOES
 *   Two companies with the same revenue, gross margin and earnings.
 *   The only things that differ are Owner Dependency and Revenue Engine Quality.
 *   Those two inputs move each company's multiple inside the range that
 *   like-kind companies actually sold for. Valuation = multiple x earnings.
 *   No debt is included.
 *
 * SDE vs EBITDA (do not mix them)
 *   SDE includes one working owner's pay. EBITDA does not.
 *   The same sale price is a low multiple of SDE and a higher multiple of EBITDA.
 *   INDUSTRIES below are closed-sale multiples of SDE.
 *   EBITDA_BANDS below are multiples of EBITDA by company size.
 *   compute() uses one basis for both companies, never both.
 *
 * SOURCES
 *   INDUSTRIES: BizBuySell closed sales, Q3 2021 to Q2 2026 (average, low, high x SDE).
 *     "P" = published quartiles. "E" = estimated as 0.68x and 1.21x of the average.
 *   EBITDA_BANDS: IBBA / M&A Source Market Pulse (Q4 2025, Q2 2026) blended with GF Data.
 *     The "under $2M" band is an assumption: IBBA SDE multiples converted to EBITDA
 *     by subtracting a market-rate owner salary.
 *   EFFECTS: how much of the value the two drivers swing, worst to best.
 *     Owner dependency 15% / 29% / 40%: Tax Court key-person discounts (10% to 25%)
 *     and Value Builder offer data. Revenue engine 5% / 12% / 18%: inference only,
 *     no sale data isolates it. Treat every figure here as an assumption.
 *   ROOFING: an industry row can carry its own EBITDA range and driver effects (7th item).
 *     Roofing does. It is calibrated to the roofer deal set behind the original graphic:
 *     at the default inputs it returns 4.5x and 6.2x EBITDA. That deal set outranks the
 *     public sector proxy for roofers. Its SDE figures are still the construction proxy.
 */
(function (root) {
  "use strict";

  // [sector, business type, average x SDE, low x SDE, high x SDE, quartile source]
  var INDUSTRIES = [
    ["Automotive","Auto repair and service",2.85,1.94,3.45,"E"],
    ["Automotive","Auto body / collision (auto repair proxy)",2.85,1.94,3.45,"E"],
    ["Automotive","Car dealerships",2.98,2.03,3.61,"E"],
    ["Automotive","Car washes (often includes real estate)",4.87,3.31,5.89,"E"],
    ["Automotive","Equipment rental and dealers",3.17,2.16,3.84,"E"],
    ["Automotive","Gas stations",3.78,2.57,4.57,"E"],
    ["Automotive","Towing",3.28,2.23,3.97,"E"],
    ["Automotive","Junk and salvage yards",4.11,2.79,4.97,"E"],
    ["Automotive","Marine / boat service",2.94,2,3.56,"E"],
    ["Beauty","Hair salons and barber shops",2.1,1.43,2.54,"E"],
    ["Beauty","Nail salons",1.74,1.18,2.11,"E"],
    ["Beauty","Massage",2.21,1.5,2.67,"E"],
    ["Beauty","Spas and small med spas",2.31,1.57,2.8,"E"],
    ["Construction and trades","Roofing",2.65,1.8,3.21,"E",{ebitdaLow:3.9776,ebitdaHigh:6.2,owner:0.472568,engine:0.1955664,note:"Roofing company sales: 4.5x EBITDA for an owner-dependent company, 6.2x for one that runs without the owner (roofer deal set behind the original graphic)."}],
  ["Construction and trades","Remodeling, GC, painting, flooring, garage door, restoration (sector proxy)",2.65,1.8,3.21,"E"],
    ["Construction and trades","HVAC",2.83,1.99,3.33,"P"],
    ["Construction and trades","Plumbing",2.61,1.66,3.15,"P"],
    ["Construction and trades","Electrical and mechanical contracting",2.77,1.88,3.35,"E"],
    ["Construction and trades","Concrete",2.54,1.73,3.07,"E"],
    ["Construction and trades","Heavy construction",2.78,1.89,3.36,"E"],
    ["Construction and trades","Building material / hardware stores",3.28,2.23,3.97,"E"],
    ["Education","Day care and child care",3.28,2.23,3.97,"E"],
    ["Education","Preschools",3.09,2.1,3.74,"E"],
    ["Education","Schools and tutoring",2.63,1.79,3.18,"E"],
    ["Entertainment","Banquet halls",2.75,1.87,3.33,"E"],
    ["Entertainment","Bowling alleys",4.07,2.77,4.92,"E"],
    ["Entertainment","Golf courses and services",3.03,2.06,3.67,"E"],
    ["Financial","Accounting and tax practices",2.27,1.57,2.72,"E"],
    ["Financial","Insurance agencies",2.87,1.98,3.44,"E"],
    ["Financial","Medical billing",3.92,2.67,4.74,"E"],
    ["Food","Restaurants",2.18,1.48,2.64,"E"],
    ["Food","Bars, pubs, taverns",2.76,1.88,3.34,"E"],
    ["Food","Coffee shops and cafes",2.27,1.54,2.75,"E"],
    ["Food","Bakeries",2.44,1.66,2.95,"E"],
    ["Food","Breweries",3.34,2.27,4.04,"E"],
    ["Food","Food trucks",2.03,1.38,2.46,"E"],
    ["Health","Dental practices",2.75,1.87,3.33,"E"],
    ["Health","Medical practices",2.39,1.63,2.89,"E"],
    ["Health","Home health care",3,2.04,3.63,"E"],
    ["Health","Assisted living / nursing",4.3,2.92,5.2,"E"],
    ["Health","Gyms and fitness centers",2.54,1.73,3.07,"E"],
    ["Health","Dance, Pilates, yoga studios",2.16,1.47,2.61,"E"],
    ["Retail","Pharmacies",2.85,1.94,3.45,"E"],
    ["Retail","Grocery / supermarkets",2.68,1.82,3.24,"E"],
    ["Retail","Convenience stores",2.41,1.64,2.92,"E"],
    ["Retail","Liquor stores",3.39,2.31,4.1,"E"],
    ["Retail","Clothing and accessories",2.32,1.58,2.81,"E"],
    ["Retail","Furniture stores",2.82,1.92,3.41,"E"],
    ["Retail","Jewelry stores",2.13,1.45,2.58,"E"],
    ["Retail","Nursery and garden centers",3.28,2.23,3.97,"E"],
    ["Retail","Flower shops",2.04,1.39,2.47,"E"],
    ["Retail","Dollar stores",1.46,0.99,1.77,"E"],
    ["Retail","Vending machines",2.3,1.56,2.78,"E"],
    ["Retail","Retail, other",2.62,1.62,3.08,"P"],
    ["Manufacturing","Industrial and commercial machinery",3.56,2.42,4.31,"E"],
    ["Manufacturing","Machine shops and tooling",3.51,2.39,4.25,"E"],
    ["Manufacturing","Metal products",3.27,2.22,3.96,"E"],
    ["Manufacturing","Rubber and plastics",4.24,2.88,5.13,"E"],
    ["Manufacturing","Food manufacturing",2.7,1.84,3.27,"E"],
    ["Manufacturing","Printing and paper",2.59,1.76,3.13,"E"],
    ["Manufacturing","Sign manufacturing",2.61,1.77,3.16,"E"],
    ["Online and tech","IT services and MSPs",3.22,2.19,3.9,"E"],
    ["Online and tech","Software and apps (micro SaaS)",3.25,2.21,3.93,"E"],
    ["Online and tech","Websites and e-commerce",3.37,2.63,3.99,"P"],
    ["Online and tech","Marketing, graphic and web design agencies",2.72,1.85,3.29,"E"],
    ["Online and tech","Phone and computer repair",1.88,1.28,2.27,"E"],
    ["Pet","Dog daycare and boarding",3.27,2.22,3.96,"E"],
    ["Pet","Pet grooming",2.3,1.56,2.78,"E"],
    ["Services","Pest control",2.46,1.69,3,"P"],
    ["Services","Landscaping and yard service",2.49,1.69,3.01,"E"],
    ["Services","Cleaning / janitorial",2.25,1.53,2.72,"E"],
    ["Services","Pool service and other services (sector proxy)",2.61,1.75,3.13,"P"],
    ["Services","Laundromats",3.7,2.52,4.48,"E"],
    ["Services","Dry cleaners",2.11,1.43,2.55,"E"],
    ["Services","Funeral homes",4.28,2.91,5.18,"E"],
    ["Services","Property management",2.66,1.81,3.22,"E"],
    ["Services","Staffing agencies",2.66,1.81,3.22,"E"],
    ["Services","Architecture and engineering",2.63,1.79,3.18,"E"],
    ["Services","Law firms (where saleable)",1.97,1.34,2.38,"E"],
    ["Services","Security businesses",2.86,1.94,3.46,"E"],
    ["Services","Waste management and recycling",3.25,2.21,3.93,"E"],
    ["Services","Locksmith",2.35,1.6,2.84,"E"],
    ["Transport","Trucking",3,2.04,3.63,"E"],
    ["Transport","Moving and shipping",2.52,1.71,3.05,"E"],
    ["Transport","Storage and warehousing",3.41,2.32,4.13,"E"],
    ["Transport","Delivery and service routes",1.75,0.92,2.22,"P"],
    ["Wholesale","Durable goods distribution",3.05,2.07,3.69,"E"],
    ["Wholesale","Nondurable goods distribution",2.89,1.97,3.5,"E"],
    ["All","All industries (use when nothing fits)",2.58,1.75,3.13,"E"]  ];

  var ALL_INDUSTRY_AVG_SDE = 2.58;
  var DEFAULT_INDUSTRY = 13; // roofing, remodeling and trades

  // Multiples of EBITDA by estimated company value.
  var EBITDA_BANDS = [
    { maxValue: 2e6, low: 3.0, high: 4.5, label: "under $2M (assumed)" },
    { maxValue: 5e6, low: 3.25, high: 5.0, label: "$2M to $5M" },
    { maxValue: 10e6, low: 4.5, high: 6.0, label: "$5M to $10M" },
    { maxValue: 25e6, low: 5.5, high: 7.0, label: "$10M to $25M" },
    { maxValue: Infinity, low: 6.0, high: 7.5, label: "$25M to $50M" }
  ];

  // Share of value each driver swings from worst to best.
  var EFFECTS = {
    conservative: { owner: 0.15, engine: 0.05 },
    base: { owner: 0.29, engine: 0.12 },
    aggressive: { owner: 0.40, engine: 0.18 }
  };

  // Owner dependency = share of sales that need the owner personally.
  // At this percent or higher the full owner discount applies.
  var OWNER_FULL_DISCOUNT_AT = 50;

  // How far the industry can pull an EBITDA band up or down (assumption).
  var INDUSTRY_FACTOR_MIN = 0.8;
  var INDUSTRY_FACTOR_MAX = 1.25;

  // The multiple may leave the observed range by this share of its width.
  var RANGE_EXTENSION = 0.25;

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  // Range of multiples for this business type, basis and earnings.
  function range(industryIndex, basis, earnings) {
    var ind = INDUSTRIES[industryIndex] || INDUSTRIES[INDUSTRIES.length - 1];
    if (basis === "sde") {
      var est = ind[2] * earnings;
      var f = est < 5e5 ? 0.85 : est < 1e6 ? 1.0 : 1.1; // IBBA size steps 2.0x / 2.8x / 3.1x
      return { low: ind[3] * f, high: ind[4] * f, label: ind[1] + ", closed sales x SDE", own: ind[6] };
    }
    if (ind[6]) return { low: ind[6].ebitdaLow, high: ind[6].ebitdaHigh, label: ind[1].toLowerCase() + " deal set, x EBITDA", own: ind[6] };
    var band = EBITDA_BANDS[EBITDA_BANDS.length - 1];
    for (var i = 0; i < EBITDA_BANDS.length; i++) {
      var mid = (EBITDA_BANDS[i].low + EBITDA_BANDS[i].high) / 2;
      if (mid * earnings < EBITDA_BANDS[i].maxValue) { band = EBITDA_BANDS[i]; break; }
    }
    var k = clamp(ind[2] / ALL_INDUSTRY_AVG_SDE, INDUSTRY_FACTOR_MIN, INDUSTRY_FACTOR_MAX);
    return { low: band.low * k, high: band.high * k, label: "companies worth " + band.label + ", x EBITDA" };
  }

  // Multiple for one company. ownerDependency and engineQuality are 0 to 100.
  function multiple(r, ownerDependency, engineQuality, scenario) {
    var e = EFFECTS[scenario] || EFFECTS.base;
    if (r.own) e = { owner: r.own.owner * e.owner / EFFECTS.base.owner, engine: r.own.engine * e.engine / EFFECTS.base.engine };
    var ownerScore = 1 - clamp(ownerDependency / OWNER_FULL_DISCOUNT_AT, 0, 1); // 1 = runs without the owner
    var engineScore = clamp(engineQuality / 100, 0, 1); // 1 = predictable, owner-independent demand
    var mid = (r.low + r.high) / 2;
    var m = mid * (1 + e.owner * (ownerScore - 0.5) + e.engine * (engineScore - 0.5));
    var w = r.high - r.low;
    return clamp(m, r.low - RANGE_EXTENSION * w, r.high + RANGE_EXTENSION * w);
  }

  /*
   * input: { industry, revenue, grossMargin, earningsMargin, basis: "ebitda" | "sde",
   *          scenario, a: { owner, engine }, b: { owner, engine } }
   * Gross margin is held equal on both sides and does not move the multiple.
   */
  function compute(input) {
    var earnings = input.revenue * input.earningsMargin / 100;
    var r = range(input.industry, input.basis, earnings);
    function side(s) {
      var m = multiple(r, s.owner, s.engine, input.scenario);
      return { multiple: m, valuation: m * earnings };
    }
    var a = side(input.a), b = side(input.b);
    return {
      basis: input.basis, earnings: earnings, range: r, a: a, b: b,
      gap: b.valuation - a.valuation, spread: b.multiple - a.multiple,
      industry: INDUSTRIES[input.industry]
    };
  }

  root.ValuationModel = {
    INDUSTRIES: INDUSTRIES, EBITDA_BANDS: EBITDA_BANDS, EFFECTS: EFFECTS,
    DEFAULT_INDUSTRY: DEFAULT_INDUSTRY, range: range, multiple: multiple, compute: compute
  };
})(typeof window !== "undefined" ? window : globalThis);
