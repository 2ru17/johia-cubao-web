import React, { useEffect, useState } from 'react';
import PageMeta from '../components/seo/PageMeta';
import AnimatedSection from '../components/ui/AnimatedSection';
import SectionWrapper from '../components/ui/SectionWrapper';
import Button from '../components/ui/Button';
import {
  IconBrandYoutube,
  IconZoomIn,
  IconBrandInstagram,
  IconBrandFacebook,
  IconPlayerPlayFilled,
} from '@tabler/icons-react';

import Lightbox from 'yet-another-react-lightbox';
import Captions from 'yet-another-react-lightbox/plugins/captions';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/captions.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';

import { useSiteSettings } from '../context/SiteSettingsContext';
import { defaultGalleryPhotos } from '../data/defaultGalleryPhotos';
import { extractYouTubeId, fetchCmsGalleryItems } from '../lib/cms';

const categories = ['All', 'Sundays', 'Community', 'Events'];
const BATCH_SIZE = 12;

export default function Media() {
  const { settings } = useSiteSettings();
  const { social } = settings.links;

  const [photos, setPhotos] = useState(defaultGalleryPhotos);
  const [index, setIndex] = useState(-1);
  const [activeCategory, setActiveCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [isSpotlightPlaying, setIsSpotlightPlaying] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCmsGalleryItems().then((remote) => {
      if (active && Array.isArray(remote) && remote.length > 0) {
        setPhotos(remote);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const spotlightVideoId = settings.spotlight_enabled
    ? extractYouTubeId(settings.spotlight_youtube_url)
    : null;

  const categoryCounts = categories.reduce((acc, cat) => {
    acc[cat] = cat === 'All' ? photos.length : photos.filter((p) => p.category === cat).length;
    return acc;
  }, {});

  const filteredPhotos =
    activeCategory === 'All' ? photos : photos.filter((p) => p.category === activeCategory);

  const visiblePhotos = filteredPhotos.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPhotos.length;

  const slides = filteredPhotos.map((p) => ({
    src: p.src,
    alt: p.alt,
    title: p.category,
    description: p.caption || p.alt,
  }));

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setVisibleCount(BATCH_SIZE);
    setIndex(-1);
  };

  return (
    <div className="flex flex-col w-full bg-background-light dark:bg-background-dark">
      <PageMeta title="Media" description="Watch our latest sermons and see life in community." />

      {/* Hero / Watch & Listen + Optional YouTube Spotlight Facade */}
      <section
        className={`relative pt-40 ${
          spotlightVideoId ? 'pb-24' : 'pb-32'
        } flex items-center justify-center overflow-hidden bg-aurora border-b border-white/5`}
      >
        <div className="absolute inset-0 bg-overlay-dark/90 z-0"></div>
        <div className="container mx-auto px-6 relative z-10 text-center">
          <AnimatedSection variant="scale">
            <h1 className="text-fluid-h1 font-extrabold font-heading text-shimmer mb-6">
              Watch &amp; Listen
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 font-sans font-medium max-w-3xl mx-auto drop-shadow-sm leading-relaxed mb-8">
              Catch up on the latest messages, worship moments, and inspiring stories from our community.
            </p>
            <Button
              variant="solid"
              href={social.youtube}
              target="_blank"
              className="!bg-[#FF0000] !text-white hover:!bg-white dark:hover:!bg-white hover:!text-[#FF0000] dark:hover:!text-[#FF0000] border-none inline-flex gap-2 shadow-[0_0_20px_rgba(255,0,0,0.3)] transition-all"
            >
              <IconBrandYoutube /> Subscribe on YouTube
            </Button>
          </AnimatedSection>

          {/* Click-to-Play Lite YouTube Spotlight Facade */}
          {spotlightVideoId && (
            <AnimatedSection variant="rise" delay={0.15} className="max-w-4xl mx-auto mt-12">
              {(settings.spotlight_title || settings.spotlight_subtitle) && (
                <div className="mb-4 text-center">
                  {settings.spotlight_title && (
                    <h2 className="text-2xl md:text-3xl font-extrabold font-heading text-white">
                      {settings.spotlight_title}
                    </h2>
                  )}
                  {settings.spotlight_subtitle && (
                    <p className="text-sm md:text-base text-gray-300 mt-1">
                      {settings.spotlight_subtitle}
                    </p>
                  )}
                </div>
              )}

              <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-black">
                {isSpotlightPlaying ? (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${spotlightVideoId}?autoplay=1&rel=0`}
                    title={settings.spotlight_title || 'JOHIA Cubao Featured Message'}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsSpotlightPlaying(true)}
                    aria-label={`Play ${settings.spotlight_title || 'featured video'}`}
                    className="group relative w-full h-full block cursor-pointer focus:outline-none"
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${spotlightVideoId}/hqdefault.jpg`}
                      alt={settings.spotlight_title || 'Featured Sunday Message'}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="eager"
                    />
                    <div className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-colors flex items-center justify-center">
                      <span className="w-20 h-14 rounded-2xl bg-[#FF0000] group-hover:scale-110 transition-transform shadow-2xl flex items-center justify-center text-white">
                        <IconPlayerPlayFilled size={28} />
                      </span>
                    </div>
                  </button>
                )}
              </div>
            </AnimatedSection>
          )}
        </div>
      </section>

      {/* Upgraded Life in Community Editorial Gallery */}
      <SectionWrapper className="bg-background-light dark:bg-background-dark border-b border-gray-100 dark:border-white/5 py-24">
        <AnimatedSection className="text-center mb-10">
          <h2 className="text-4xl md:text-5xl font-bold font-heading text-text-dark dark:text-text-light mb-4">
            Life in Community
          </h2>
          <p className="text-text-dark/80 dark:text-gray-300 font-sans max-w-2xl mx-auto text-lg font-medium">
            A glimpse of our church family worshiping, serving, and doing life together.
          </p>
        </AnimatedSection>

        <AnimatedSection className="max-w-7xl mx-auto px-6 mb-10">
          <div className="flex flex-wrap justify-center gap-3">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryChange(category)}
                className={`px-5 py-2 rounded-full font-bold text-sm transition-all shadow-sm cursor-pointer ${
                  activeCategory === category
                    ? 'bg-brand-yellow text-text-dark'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-brand-yellow border border-gray-200 dark:border-gray-700'
                }`}
              >
                {category} <span className="opacity-70 font-normal">({categoryCounts[category] || 0})</span>
              </button>
            ))}
          </div>
        </AnimatedSection>

        {/* Balanced Responsive Editorial Grid (no scroll trap, no TiltCard clipping) */}
        <AnimatedSection variant="rise" className="max-w-7xl mx-auto px-6">
          {visiblePhotos.length === 0 ? (
            <div className="py-20 text-center text-gray-500">
              No photos found in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visiblePhotos.map((photo, idx) => (
                <button
                  key={`${activeCategory}-${photo.src}-${idx}`}
                  type="button"
                  onClick={() => setIndex(idx)}
                  className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-neutral-900 border border-gray-200 dark:border-white/10 shadow-sm hover:shadow-xl hover:border-brand-yellow/60 transition-all duration-300 cursor-pointer text-left"
                >
                  <img
                    src={photo.src}
                    alt={photo.alt || `JOHIA Cubao Community Photo ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4">
                    <div className="flex justify-between items-start">
                      <span className="px-2.5 py-1 rounded-full bg-brand-yellow text-text-dark text-[11px] font-bold uppercase tracking-wider shadow-sm">
                        {photo.category}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center">
                        <IconZoomIn size={18} />
                      </span>
                    </div>
                    {(photo.caption || photo.alt) && (
                      <p className="text-white text-sm font-medium leading-snug line-clamp-2 drop-shadow">
                        {photo.caption || photo.alt}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Progressive Pagination */}
          {hasMore && (
            <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
                className="px-8 py-3 rounded-full bg-brand-yellow hover:bg-yellow-400 text-text-dark font-bold text-sm uppercase tracking-wider shadow-md transition-all cursor-pointer"
              >
                Load More Photos ({filteredPhotos.length - visibleCount} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredPhotos.length)}
                className="px-6 py-3 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-brand-yellow text-text-dark dark:text-gray-200 font-bold text-sm transition-all cursor-pointer"
              >
                Show All ({filteredPhotos.length})
              </button>
            </div>
          )}
        </AnimatedSection>

        <Lightbox
          index={index}
          open={index >= 0}
          close={() => setIndex(-1)}
          slides={slides}
          plugins={[Captions, Counter, Thumbnails]}
          className="z-[9999]"
        />
      </SectionWrapper>

      {/* SECTION 2: SOCIAL MEDIA / STAY CONNECTED */}
      <section className="bg-white dark:bg-[#111] py-24 relative overflow-hidden border-b border-gray-100 dark:border-white/5">
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02]"
          style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '32px 32px' }}
        ></div>
        <div className="container mx-auto px-6 relative z-10">
          <AnimatedSection variant="fade" className="max-w-6xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-extrabold font-heading text-text-dark dark:text-text-light mb-4">
                Stay Connected
              </h2>
              <p className="text-gray-500 font-medium text-lg max-w-2xl mx-auto">
                Follow us on our official social media channels for daily encouragement, live updates, and community news.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6 max-w-5xl mx-auto">
              <a
                href={social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="group block bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-3xl p-6 hover:shadow-2xl hover:border-[#1877F2]/50 transition-all duration-300 transform hover:-translate-y-2 text-center"
              >
                <div className="mx-auto w-16 h-16 bg-[#1877F2]/10 rounded-full flex items-center justify-center text-[#1877F2] mb-4 group-hover:bg-[#1877F2] group-hover:text-white transition-colors duration-300">
                  <IconBrandFacebook size={32} />
                </div>
                <h3 className="text-xl font-bold font-heading text-text-dark dark:text-text-light mb-1 group-hover:text-[#1877F2] transition-colors">
                  JOHIA Cubao
                </h3>
                <p className="text-gray-500 mb-4 font-medium text-sm">Main FB Page</p>
                <span className="inline-flex font-bold text-[#1877F2] group-hover:underline text-sm">
                  Follow {social.facebookHandle}
                </span>
              </a>

              <a
                href={social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="group block bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-3xl p-6 hover:shadow-2xl hover:border-[#E4405F]/50 transition-all duration-300 transform hover:-translate-y-2 text-center"
              >
                <div className="mx-auto w-16 h-16 bg-[#E4405F]/10 rounded-full flex items-center justify-center text-[#E4405F] mb-4 group-hover:bg-[#E4405F] group-hover:text-white transition-colors duration-300">
                  <IconBrandInstagram size={32} />
                </div>
                <h3 className="text-xl font-bold font-heading text-text-dark dark:text-text-light mb-1 group-hover:text-[#E4405F] transition-colors">
                  Instagram
                </h3>
                <p className="text-gray-500 mb-4 font-medium text-sm">Photos and stories</p>
                <span className="inline-flex font-bold text-[#E4405F] group-hover:underline text-sm">
                  Follow {social.instagramHandle}
                </span>
              </a>

              <a
                href={social.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="group block bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-3xl p-6 hover:shadow-2xl hover:border-[#FF0000]/50 transition-all duration-300 transform hover:-translate-y-2 text-center"
              >
                <div className="mx-auto w-16 h-16 bg-[#FF0000]/10 rounded-full flex items-center justify-center text-[#FF0000] mb-4 group-hover:bg-[#FF0000] group-hover:text-white transition-colors duration-300">
                  <IconBrandYoutube size={32} />
                </div>
                <h3 className="text-xl font-bold font-heading text-text-dark dark:text-text-light mb-1 group-hover:text-[#FF0000] transition-colors">
                  YouTube
                </h3>
                <p className="text-gray-500 mb-4 font-medium text-sm">Sermons &amp; Livestreams</p>
                <span className="inline-flex font-bold text-[#FF0000] group-hover:underline text-sm">
                  Watch {social.youtubeHandle}
                </span>
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              <a
                href={social.wildfireFacebook}
                target="_blank"
                rel="noopener noreferrer"
                className="group block bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-3xl p-6 hover:shadow-2xl hover:border-[#003314]/50 transition-all duration-300 transform hover:-translate-y-2 text-center"
              >
                <div className="mx-auto w-16 h-16 bg-[#003314]/10 rounded-full flex items-center justify-center text-[#003314] mb-4 group-hover:bg-[#003314] group-hover:text-white transition-colors duration-300">
                  <IconBrandFacebook size={32} />
                </div>
                <h3 className="text-xl font-bold font-heading text-text-dark dark:text-text-light mb-1 group-hover:text-[#003314] transition-colors">
                  Wildfire
                </h3>
                <p className="text-gray-500 mb-4 font-medium text-sm">Youth Ministry</p>
                <span className="inline-flex font-bold text-[#003314] group-hover:underline text-sm">
                  Follow {social.wildfireHandle}
                </span>
              </a>

              <a
                href={social.lincFacebook}
                target="_blank"
                rel="noopener noreferrer"
                className="group block bg-gray-50 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-3xl p-6 hover:shadow-2xl hover:border-[#E5B53B]/50 transition-all duration-300 transform hover:-translate-y-2 text-center"
              >
                <div className="mx-auto w-16 h-16 bg-[#E5B53B]/10 rounded-full flex items-center justify-center text-[#E5B53B] mb-4 group-hover:bg-[#E5B53B] group-hover:text-white transition-colors duration-300">
                  <IconBrandFacebook size={32} />
                </div>
                <h3 className="text-xl font-bold font-heading text-text-dark dark:text-text-light mb-1 group-hover:text-[#E5B53B] transition-colors">
                  LinC
                </h3>
                <p className="text-gray-500 mb-4 font-medium text-sm">Young Adults</p>
                <span className="inline-flex font-bold text-[#E5B53B] group-hover:underline text-sm">
                  Follow {social.lincHandle}
                </span>
              </a>
            </div>
          </AnimatedSection>
        </div>
      </section>
    </div>
  );
}
