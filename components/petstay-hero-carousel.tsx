"use client";

import Image from "next/image";
import { A11y, Autoplay, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";

const heroSlides = [
  { src: "/images/petstay-hero1.jpg", alt: "A golden retriever playing in a sunny garden" },
  { src: "/images/petstay-hero2.jpg", alt: "A golden retriever resting comfortably on a hotel bed" },
  { src: "/images/petstay-hero3.jpg", alt: "A happy little dog enjoying a cozy bed" },
  { src: "/images/petstay-hero4.jpg", alt: "A cat curled up for a peaceful nap" },
];

export function PetStayHeroCarousel() {
  return (
    <section aria-label="PetStay featured stays" className="petstay-hero-carousel relative h-[210px] overflow-hidden rounded-[28px] bg-[#d9c0a6] sm:h-[300px] lg:h-[348px]">
      <Swiper
        modules={[A11y, Autoplay, Pagination]}
        className="h-full w-full"
        slidesPerView={1}
        speed={650}
        loop
        grabCursor
        autoplay={{ delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true }}
        pagination={{ clickable: true }}
        a11y={{ paginationBulletMessage: "Go to slide {{index}}" }}
        onSwiper={(swiper) => {
          if (!swiper.autoplay.running) swiper.autoplay.start();
        }}
      >
        {heroSlides.map((slide) => (
          <SwiperSlide key={slide.src} className="relative h-full">
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={slide.src === heroSlides[0].src}
              sizes="(max-width: 1440px) 100vw, 1440px"
              className="object-cover object-center"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent" />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
