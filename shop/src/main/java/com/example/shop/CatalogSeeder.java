package com.example.shop;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/**
 * Seeds the NammaAngadi fashion catalogue.
 *
 * <p>Each "style" is stored as one row per size (the existing variant-group model), so the
 * storefront can offer real per-size stock, size selection on the product page and a normal
 * cart/checkout flow without any schema or API changes.</p>
 */
@Component
@RequiredArgsConstructor
public class CatalogSeeder implements CommandLineRunner {
    private final ProductRepository products;
    private final CategoryRepository categories;

    private int order = 0;

    @Override
    public void run(String... args) {
        Category ethnic = category("Women's Ethnic", "womens-ethnic");
        Category western = category("Women's Western", "womens-western");
        Category casual = category("Men's Casual", "mens-casual");
        Category formal = category("Men's Formal", "mens-formal");
        Category footwear = category("Footwear", "footwear");
        Category accessories = category("Accessories", "accessories");
        Category beauty = category("Beauty & Grooming", "beauty");
        Category jewellery = category("Jewellery", "jewellery");

        // ---------------------------------------------------------------- Women's Ethnic
        style(ethnic, "Rani Pink Banarasi Silk Saree", "Kashi Weaves", "rani-pink-banarasi-silk-saree",
                "4499", "7999", "4.8", 214, true,
                "Handwoven Banarasi silk in deep rani pink with a fine zari border and unstitched blouse piece.",
                "Woven on traditional pit looms in Varanasi, this saree takes nearly a week to complete. The zari border catches the light while the pure silk drape stays feather-light. Dry clean only.",
                images("photo-1610030469983-98e550d6193c", "photo-1445205170230-053b83016050"),
                sizes("Free Size"), "NA-FS-ET01", 9);

        style(ethnic, "Emerald Flared Anarkali Set", "Kora & Co.", "emerald-flared-anarkali-set",
                "2499", "3999", "4.6", 148, true,
                "Floor-length emerald anarkali kurta with a matching dupatta in soft georgette.",
                "A festive silhouette with a fitted bodice and a full flared hem that moves beautifully. Comes with an organza dupatta and cigarette pants. Hand wash separately in cold water.",
                images("photo-1609357605129-26f69add5d6e"),
                sizes("S", "M", "L", "XL"), "NA-FS-ET02", 12);

        style(ethnic, "Sand Chikankari Kurta Set", "Lucknow Atelier", "sand-chikankari-kurta-set",
                "1899", "2799", "4.5", 96, false,
                "Hand-embroidered chikankari on breathable cotton-silk, paired with a tonal dupatta.",
                "Each piece is embroidered by artisans in Lucknow using traditional shadow-work stitches. Light enough for long summer evenings and elegant enough for celebrations.",
                images("photo-1551163943-3f6a855d1153"),
                sizes("S", "M", "L", "XL"), "NA-FS-ET03", 10);

        // --------------------------------------------------------------- Women's Western
        style(western, "Scarlet Floral Midi Dress", "Mirae", "scarlet-floral-midi-dress",
                "1599", "2499", "4.7", 182, true,
                "A breezy floral midi with a smocked waist, flutter sleeves and a flattering A-line fall.",
                "Cut from airy viscose that drapes without clinging. Style it with white sneakers for the day or strappy sandals after dark. Machine wash cold, gentle cycle.",
                images("photo-1572804013309-59a88b7e92f1", "photo-1496747611176-843222e1e57c"),
                sizes("S", "M", "L", "XL"), "NA-FS-WW01", 14);

        style(western, "Maroon Wrap Midi Dress", "Mirae", "maroon-wrap-midi-dress",
                "1799", "2999", "4.5", 121, false,
                "A fluid maroon wrap dress with a tie waist and soft pleated skirt.",
                "The wrap silhouette adjusts to your shape and transitions from work to dinner effortlessly. Fabric: recycled crepe with a matte finish.",
                images("photo-1585487000160-6ebcfceb0d03"),
                sizes("S", "M", "L", "XL"), "NA-FS-WW02", 11);

        style(western, "Ivory Eyelet Sundress", "Saanjh", "ivory-eyelet-sundress",
                "1299", "1999", "4.4", 87, false,
                "An ivory cotton sundress with delicate eyelet detailing and adjustable straps.",
                "Breathable 100% cotton with a fitted bodice and tiered skirt. A holiday wardrobe staple that works over a swimsuit or under a denim jacket.",
                images("photo-1515372039744-b8f02a3ae446"),
                sizes("S", "M", "L", "XL"), "NA-FS-WW03", 13);

        style(western, "Plum Off-Shoulder Gown", "Noir Atelier", "plum-off-shoulder-gown",
                "2699", "4499", "4.6", 64, true,
                "A sculpted off-shoulder evening gown in rich plum with a sweeping floor-length skirt.",
                "Designed for cocktail evenings and receptions. The structured bodice has hidden boning and a concealed back zip. Dry clean only.",
                images("photo-1566174053879-31528523f8ae", "photo-1595777457583-95e059d581b8"),
                sizes("S", "M", "L", "XL"), "NA-FS-WW04", 7);

        style(western, "Rose Wide-Leg Trousers", "Studio Kora", "rose-wide-leg-trousers",
                "999", "1599", "4.3", 73, false,
                "High-rise wide-leg trousers in dusty rose with a pleated front and side pockets.",
                "A relaxed tailored fit that elongates the leg. Pair with a tucked-in shirt or a cropped blouse. Fabric: poly-viscose suiting.",
                images("photo-1594633312681-425c7b97ccd1"),
                sizes("26", "28", "30", "32", "34"), "NA-FS-WW05", 15);

        style(western, "Light Wash Denim Shirt", "Indigo Threads", "light-wash-denim-shirt",
                "1199", "1799", "4.4", 59, false,
                "An easy oversized denim shirt in a soft light wash with chest pockets and a curved hem.",
                "Washed for a lived-in feel from day one. Wear it buttoned, open over a tee, or knotted at the waist. 100% cotton denim.",
                images("photo-1591369822096-ffd140ec948f", "photo-1596755094514-f87e34085b2c"),
                sizes("S", "M", "L", "XL"), "NA-FS-WW06", 12);

        // ------------------------------------------------------------------ Men's Casual
        style(casual, "Everyday White Crew Tee", "Basics Lab", "everyday-white-crew-tee",
                "499", "799", "4.4", 264, true,
                "The perfect white crew-neck tee in heavyweight combed cotton with a clean ribbed collar.",
                "Pre-shrunk 240 GSM cotton that holds its shape wash after wash. The subtle regular fit works on its own or as a layering essential.",
                images("photo-1521572163474-6864f9cf17ab", "photo-1554568218-0f1715e72254"),
                sizes("S", "M", "L", "XL", "XXL"), "NA-FS-MC01", 22);

        style(casual, "Onyx Graphic Oversized Tee", "Basics Lab", "onyx-graphic-oversized-tee",
                "699", "1099", "4.5", 176, true,
                "An oversized drop-shoulder tee in washed black with a minimal hand-drawn chest graphic.",
                "Relaxed through the shoulders with a boxy hem. Pair with slim jeans or cargos. 100% cotton, machine wash cold inside out.",
                images("photo-1503341504253-dff4815485f1", "photo-1618354691373-d851c5c3a990"),
                sizes("S", "M", "L", "XL", "XXL"), "NA-FS-MC02", 18);

        style(casual, "Blue Denim Casual Shirt", "Indigo Threads", "blue-denim-casual-shirt",
                "1299", "1999", "4.6", 132, true,
                "A classic mid-wash denim shirt with a spread collar and contrast stitching.",
                "Cut from 6 oz denim that softens with every wear. Layer it open over a white tee or button it up with chinos. 100% cotton.",
                images("photo-1596755094514-f87e34085b2c", "photo-1602810318383-e386cc2a3ccf"),
                sizes("S", "M", "L", "XL"), "NA-FS-MC03", 16);

        style(casual, "Tan Suede Bomber Jacket", "Ridge & Co.", "tan-suede-bomber-jacket",
                "3499", "5999", "4.7", 91, true,
                "A warm tan bomber jacket in soft faux suede with ribbed cuffs and a zip front.",
                "The tonal ribbing and clean welt pockets keep it sharp, while the brushed fabric makes it an autumn favourite. Wipe clean with a damp cloth.",
                images("photo-1591047139829-d91aecb6caea", "photo-1614252369475-531eba835eb1"),
                sizes("S", "M", "L", "XL"), "NA-FS-MC04", 8);

        style(casual, "Washed Indigo Slim Jeans", "Denim Union", "washed-indigo-slim-jeans",
                "1499", "2499", "4.4", 203, false,
                "Mid-rise slim-fit jeans in washed indigo with a hint of stretch for all-day comfort.",
                "A clean five-pocket silhouette with minimal fading at the thigh. 98% cotton, 2% elastane. Machine wash cold.",
                images("photo-1541099649105-f69ad21f3246", "photo-1542272604-787c3835535d"),
                sizes("28", "30", "32", "34", "36"), "NA-FS-MC05", 17);

        style(casual, "Noir Leather Biker Jacket", "Ridge & Co.", "noir-leather-biker-jacket",
                "4999", "7999", "4.8", 57, false,
                "An asymmetric biker jacket in supple black leather with silver-tone hardware.",
                "A timeless investment piece with quilted shoulder panels and a belted hem. Professional leather clean only.",
                images("photo-1551028719-00167b16eac5"),
                sizes("S", "M", "L", "XL"), "NA-FS-MC06", 6);

        // ------------------------------------------------------------------ Men's Formal
        style(formal, "Crisp White Oxford Shirt", "Bombay Tailors", "crisp-white-oxford-shirt",
                "1199", "1899", "4.5", 189, true,
                "A wardrobe essential in breathable Oxford cotton with a button-down collar and curved hem.",
                "A slightly relaxed fit with mother-of-pearl buttons. Tuck it into trousers for the office or wear it untucked with jeans on Friday.",
                images("photo-1603252109303-2751441dd157", "photo-1598033129183-c4f50c736f10"),
                sizes("38", "40", "42", "44"), "NA-FS-MF01", 16);

        style(formal, "Sky Blue Formal Shirt", "Bombay Tailors", "sky-blue-formal-shirt",
                "1099", "1799", "4.4", 127, false,
                "A crisp sky-blue shirt in wrinkle-resistant cotton poplin with a structured collar.",
                "Cut for a sharp, modern fit that sits neatly under a blazer. Pair it with navy trousers for meetings and celebrations alike.",
                images("photo-1620012253295-c15cc3e65df4"),
                sizes("38", "40", "42", "44"), "NA-FS-MF02", 14);

        style(formal, "Midnight Blue Three-Piece Suit", "Bombay Tailors", "midnight-blue-three-piece-suit",
                "6499", "10999", "4.8", 76, true,
                "A tailored three-piece suit in midnight blue with a structured shoulder and slim lapel.",
                "Comes with a two-button jacket, five-pocket waistcoat and flat-front trousers in fine wool-blend suiting. Dry clean only.",
                images("photo-1594938298603-c8148c4dae35", "photo-1593030761757-71fae45fa0e7"),
                sizes("38", "40", "42", "44"), "NA-FS-MF03", 6);

        style(formal, "Charcoal Slim Fit Blazer", "Noir Atelier", "charcoal-slim-fit-blazer",
                "3999", "6499", "4.6", 54, false,
                "A single-breasted charcoal blazer with notch lapels, flap pockets and a modern slim cut.",
                "Looks sharp over a tee or a formal shirt. Fully lined with a soft shoulder for easy movement. Dry clean only.",
                images("photo-1617127365659-c47fa864d8bc", "photo-1610652492500-ded49ceeb378"),
                sizes("38", "40", "42", "44"), "NA-FS-MF04", 7);

        // --------------------------------------------------------------------- Footwear
        style(footwear, "Crimson Runner Sneakers", "Stride", "crimson-runner-sneakers",
                "2499", "3999", "4.6", 231, true,
                "Lightweight running-inspired sneakers in crimson with a breathable knit upper and foam midsole.",
                "Built for city days with a cushioned footbed and durable rubber outsole. True to size.",
                images("photo-1542291026-7eec264c27ff", "photo-1549298916-b41d501d3772"),
                sizes("UK 6", "UK 7", "UK 8", "UK 9", "UK 10"), "NA-FS-FW01", 14);

        style(footwear, "Sand Retro Court Sneakers", "Stride", "sand-retro-court-sneakers",
                "2299", "3499", "4.5", 143, false,
                "Retro court sneakers in sand and cream with suede overlays and a gum sole.",
                "A vintage silhouette with modern cushioning. Pair with denim, chinos or shorts. True to size.",
                images("photo-1549298916-b41d501d3772", "photo-1595950653106-6c9ebd614d3a"),
                sizes("UK 6", "UK 7", "UK 8", "UK 9", "UK 10"), "NA-FS-FW02", 12);

        style(footwear, "Cloud White Low-Top Sneakers", "Stride", "cloud-white-low-top-sneakers",
                "1999", "2999", "4.4", 198, true,
                "Clean low-top sneakers in white with pastel accents and a lightweight cupsole.",
                "An everyday pair that goes with everything in your wardrobe. Cushioned collar and removable insole.",
                images("photo-1595950653106-6c9ebd614d3a", "photo-1606107557195-0e29a4b5b4aa"),
                sizes("UK 6", "UK 7", "UK 8", "UK 9", "UK 10"), "NA-FS-FW03", 15);

        style(footwear, "Emerald Block Heel Pumps", "Fleur", "emerald-block-heel-pumps",
                "1799", "2799", "4.3", 68, false,
                "Pointed-toe pumps in emerald with a comfortable block heel and cushioned footbed.",
                "Dress them up for weddings or wear with tailored trousers to work. Heel height: 3 inches.",
                images("photo-1560343090-f0409e92791a", "photo-1543163521-1bf539c55dd2"),
                sizes("UK 3", "UK 4", "UK 5", "UK 6", "UK 7"), "NA-FS-FW04", 9);

        style(footwear, "Tan Leather Derby Shoes", "Bridle & Co.", "tan-leather-derby-shoes",
                "2999", "4499", "4.6", 112, false,
                "Classic derby shoes in tan leather with a burnished toe and stacked heel.",
                "Hand-finished leather uppers that age beautifully. Pair with formals or smart-casual denim. True to size.",
                images("photo-1562273138-f46be4ebdf33", "photo-1614252235316-8c857d38b5f4"),
                sizes("UK 6", "UK 7", "UK 8", "UK 9", "UK 10"), "NA-FS-FW05", 10);

        // ------------------------------------------------------------------ Accessories
        style(accessories, "Tan Structured Tote Bag", "Mara Studio", "tan-structured-tote-bag",
                "1899", "2999", "4.5", 134, true,
                "A roomy structured tote in tan vegan leather with a magnetic top closure and gold-tone hardware.",
                "Fits a 14-inch laptop, a water bottle and your daily essentials. Includes a detachable inner pouch.",
                images("photo-1590874103328-eac38a683ce7", "photo-1537832816519-689ad163238b"),
                sizes("One Size"), "NA-FS-AC01", 13);

        style(accessories, "Scarlet Top-Handle Bag", "Mara Studio", "scarlet-top-handle-bag",
                "2299", "3499", "4.4", 78, false,
                "A compact top-handle bag in scarlet with a gold clasp and optional cross-body strap.",
                "Structured enough for evenings, roomy enough for a phone, card holder and lipstick. Dust bag included.",
                images("photo-1548036328-c9fa89d128fa"),
                sizes("One Size"), "NA-FS-AC02", 10);

        style(accessories, "Midnight Commuter Backpack", "Carry Co.", "midnight-commuter-backpack",
                "1499", "2299", "4.3", 92, false,
                "A water-resistant commuter backpack in midnight navy with a padded laptop sleeve and USB port.",
                "Thoughtful organisation for work and weekends: 24 L capacity, hidden back pocket and breathable shoulder straps.",
                images("photo-1584917865442-de89df76afd3", "photo-1622560480605-d83c853bc5c3"),
                sizes("One Size"), "NA-FS-AC03", 12);

        style(accessories, "Minimal White Dial Watch", "Meridian", "minimal-white-dial-watch",
                "2499", "3999", "4.6", 108, true,
                "A slim stainless-steel watch with a clean white dial, minimal markers and a mesh strap.",
                "Japanese quartz movement, 3 ATM water resistance and a 38 mm case that suits every wrist.",
                images("photo-1553062407-98eeb64c6a62", "photo-1524592094714-0f0654e20314"),
                sizes("One Size"), "NA-FS-AC04", 11);

        style(accessories, "Round Gold Wire Sunglasses", "Lune Eyewear", "round-gold-wire-sunglasses",
                "999", "1599", "4.4", 66, false,
                "Retro round sunglasses with a fine gold-tone frame and UV400 gradient lenses.",
                "Lightweight metal frames with adjustable nose pads and a hard case. Unisex fit.",
                images("photo-1511499767150-a48a237f0083", "photo-1572635196237-14b3f281503f"),
                sizes("One Size"), "NA-FS-AC05", 16);

        style(accessories, "Classic Black Wayfarer Sunglasses", "Lune Eyewear", "classic-black-wayfarer-sunglasses",
                "899", "1499", "4.5", 153, false,
                "An everyday wayfarer silhouette in glossy black with dark green UV400 lenses.",
                "A timeless shape that flatters most face shapes. Includes a protective case and microfibre cloth.",
                images("photo-1572635196237-14b3f281503f", "photo-1511499767150-a48a237f0083"),
                sizes("One Size"), "NA-FS-AC06", 18);

        // ----------------------------------------------------------------------- Beauty
        style(beauty, "Rouge Absolu Eau de Parfum", "Maison Nuit", "rouge-absolu-eau-de-parfum",
                "3499", "4999", "4.7", 119, true,
                "A bold amber-floral eau de parfum with notes of saffron, jasmine and warm vanilla.",
                "Long-wearing and intense, 100 ml. Spray onto pulse points and let it settle before layering.",
                images("photo-1594035910387-fea47794261f", "photo-1541643600914-78b084683601"),
                sizes("100 ml"), "NA-FS-BT01", 12);

        style(beauty, "Blanc Élégance Eau de Parfum", "Maison Nuit", "blanc-elegance-eau-de-parfum",
                "3299", "4799", "4.6", 94, false,
                "A luminous white-floral fragrance with bergamot, orange blossom and soft musk.",
                "Fresh enough for daytime, refined enough for evenings. 100 ml spray bottle.",
                images("photo-1541643600914-78b084683601", "photo-1594035910387-fea47794261f"),
                sizes("100 ml"), "NA-FS-BT02", 11);

        style(beauty, "Botanical Glow Face Serum", "Aura Rituals", "botanical-glow-face-serum",
                "899", "1299", "4.5", 207, true,
                "A lightweight vitamin C and niacinamide serum that brightens and evens out skin tone.",
                "Dermatologically tested and suitable for all skin types. Use 3-4 drops on cleansed skin every morning, followed by sunscreen.",
                images("photo-1556228578-8c89e6adf883", "photo-1620916566398-39f1143ab7be"),
                sizes("30 ml"), "NA-FS-BT03", 20);

        style(beauty, "Velvet Matte Lipstick", "Aura Beauty", "velvet-matte-lipstick",
                "649", "999", "4.4", 168, false,
                "A highly pigmented velvet-matte lipstick in classic red with a comfortable, non-drying finish.",
                "One swipe gives full coverage and stays put for hours. Enriched with shea butter and vitamin E.",
                images("photo-1586495777744-4413f21062fa", "photo-1631214540553-ff044a3ff1d4"),
                sizes("4.2 g"), "NA-FS-BT04", 24);

        // -------------------------------------------------------------------- Jewellery
        style(jewellery, "Kundan Statement Ring", "Meera Jewels", "kundan-statement-ring",
                "899", "1499", "4.4", 58, false,
                "An oxidised silver-tone statement ring with hand-set kundan stones.",
                "A bold cocktail ring that pairs beautifully with ethnic as well as western outfits. Comes in a velvet pouch.",
                images("photo-1535632066927-ab7c9ab60908", "photo-1605100804763-247f67b3557e"),
                sizes("Free Size"), "NA-FS-JW01", 14);

        style(jewellery, "Layered Gold Chain Necklace", "Meera Jewels", "layered-gold-chain-necklace",
                "1299", "1999", "4.5", 86, true,
                "A set of three layered gold-tone chains with delicate pendants and an adjustable clasp.",
                "Wear them together for an on-trend layered look or separately for something minimal. Nickel-free and skin-safe.",
                images("photo-1599643478518-a784e5dc4c8f", "photo-1611652022419-a9419f74343d"),
                sizes("Free Size"), "NA-FS-JW02", 13);

        style(jewellery, "Gold Tone Stack Bracelet", "Meera Jewels", "gold-tone-stack-bracelet",
                "1099", "1799", "4.3", 47, false,
                "A pair of textured gold-tone bracelets designed to be worn stacked or solo.",
                "Lightweight and easy to style with watches and rings. Adjustable lobster clasp with extender chain.",
                images("photo-1611591437281-460bfbe1220a", "photo-1573408301185-9146fe634ad0"),
                sizes("Free Size"), "NA-FS-JW03", 12);

        style(jewellery, "Solitaire Halo Ring", "Meera Jewels", "solitaire-halo-ring",
                "1599", "2499", "4.6", 63, true,
                "A brilliant-cut cubic zirconia solitaire framed by a halo of pavé stones in silver-tone metal.",
                "An elegant everyday sparkle that also works as a promise ring. Rhodium plated for lasting shine.",
                images("photo-1605100804763-247f67b3557e", "photo-1535632066927-ab7c9ab60908"),
                sizes("Free Size"), "NA-FS-JW04", 10);

        style(jewellery, "Pearl Drop Earrings", "Meera Jewels", "pearl-drop-earrings",
                "799", "1299", "4.4", 52, false,
                "Freshwater-style pearl drops suspended from sleek gold-tone hoops.",
                "A soft, luminous pair that elevates both sarees and shirt dresses. Secure push-back closures.",
                images("photo-1617038260897-41a1f14a8ca0", "photo-1535632066927-ab7c9ab60908"),
                sizes("Free Size"), "NA-FS-JW05", 15);
    }

    private Category category(String name, String slug) {
        return categories.findByName(name).orElseGet(() -> {
            Category category = Category.builder().name(name).slug(slug).build();
            return categories.save(category);
        });
    }

    private static List<String> images(String... ids) {
        return List.of(ids);
    }

    private static List<String> sizes(String... labels) {
        return List.of(labels);
    }

    private static String image(String id) {
        return "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=1200&h=1500&q=80";
    }

    private void style(Category category, String name, String brand, String group,
                       String price, String compare, String rating, int reviews, boolean featured,
                       String description, String story, List<String> images, List<String> sizes,
                       String skuBase, int stockBase) {
        int styleIndex = order++;
        Instant created = Instant.now().minusSeconds(styleIndex * 3600L);
        String main = image(images.get(0));
        String extra = images.size() > 1
                ? images.subList(1, images.size()).stream().map(CatalogSeeder::image).collect(Collectors.joining(","))
                : null;

        for (int s = 0; s < sizes.size(); s++) {
            String size = sizes.get(s);
            String sku = skuBase + "-" + size.replaceAll("[^A-Za-z0-9]", "");
            if (products.existsBySku(sku)) continue;

            int stock = stockBase + ((s * 7 + styleIndex * 3) % 9);
            if (styleIndex % 5 == 3 && s == 0 && sizes.size() > 1) {
                stock = 0; // a sold-out lead size makes the size selector behave like a real store
            }
            String slug = group + "-" + size.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-");

            products.save(Product.builder()
                    .category(category)
                    .variantGroup(group)
                    .variantLabel(size)
                    .name(name)
                    .slug(slug)
                    .sku(sku)
                    .price(new BigDecimal(price))
                    .compareAtPrice(compare == null ? null : new BigDecimal(compare))
                    .stock(stock)
                    .unit(size)
                    .origin(brand)
                    .imageUrl(main)
                    .images(extra)
                    .imageAlt(name + " by " + brand)
                    .description(description)
                    .story(story)
                    .featured(featured)
                    .rating(new BigDecimal(rating))
                    .reviewCount(reviews)
                    .createdAt(created)
                    .build());
        }
    }
}
