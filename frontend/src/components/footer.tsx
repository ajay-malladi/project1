'use client';

import Link from 'next/link';
import { Brain, Instagram, Twitter, Youtube, Mail } from 'lucide-react';

const footerLinks = {
  platform: [
    { label: 'About Us', href: '/about' },
    { label: 'How It Works', href: '/how-it-works' },
    { label: 'Success Stories', href: '/stories' },
    { label: 'Pricing', href: '/pricing' },
  ],
  community: [
    { label: 'Recovery Stories', href: '/stories' },
    { label: 'Book Exchange', href: '/books' },
    { label: 'Art Showcase', href: '/art' },
    { label: 'Challenges', href: '/challenges' },
  ],
  support: [
    { label: 'Help Center', href: '/help' },
    { label: 'Safety Guidelines', href: '/safety' },
    { label: 'Contact Us', href: '/contact' },
    { label: 'Report Issue', href: '/report' },
  ],
  legal: [
    { label: 'Privacy Policy', href: '/privacy' },
    { label: 'Terms of Service', href: '/terms' },
    { label: 'Cookie Policy', href: '/cookies' },
  ],
};

const socialLinks = [
  { icon: Instagram, href: 'https://instagram.com/realmind', label: 'Instagram' },
  { icon: Twitter, href: 'https://twitter.com/realmind', label: 'Twitter' },
  { icon: Youtube, href: 'https://youtube.com/realmind', label: 'YouTube' },
  { icon: Mail, href: 'mailto:hello@realmind.in', label: 'Email' },
];

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          {/* Brand */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <Brain className="h-8 w-8 text-primary-400" />
              <span className="text-xl font-bold text-white">RealMind</span>
            </Link>
            <p className="text-gray-400 mb-6 max-w-sm">
              Helping people break free from digital addiction and rediscover meaningful connections.
            </p>
            <div className="flex gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center hover:bg-gray-700 transition-colors"
                  aria-label={social.label}
                >
                  <social.icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Platform</h3>
            <ul className="space-y-3">
              {footerLinks.platform.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Community</h3>
            <ul className="space-y-3">
              {footerLinks.community.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Support</h3>
            <ul className="space-y-3">
              {footerLinks.support.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Legal</h3>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-gray-500 text-sm">
            © {new Date().getFullYear()} RealMind. All rights reserved.
          </p>
          <p className="text-gray-500 text-sm">
            Made with 💙 in India
          </p>
        </div>
      </div>
    </footer>
  );
}
