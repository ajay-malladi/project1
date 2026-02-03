'use client';

import { motion } from 'framer-motion';
import { Quote } from 'lucide-react';

const testimonials = [
  {
    quote: "RealMind helped me reconnect with books I loved as a child. I've read 20 books in the past 3 months after not finishing a single one for years.",
    author: 'Priya Sharma',
    location: 'Mumbai',
    avatar: 'P',
  },
  {
    quote: "The community here understands what it's like to be trapped in endless scrolling. Sharing my story was the first step to reclaiming my life.",
    author: 'Rahul Verma',
    location: 'Bangalore',
    avatar: 'R',
  },
  {
    quote: "I've made real friends through the book exchange program. We meet at cafes and discuss what we're reading. It's changed my social life completely.",
    author: 'Ananya Patel',
    location: 'Delhi',
    avatar: 'A',
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-24 bg-gradient-to-b from-gray-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Stories of Transformation
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Real people, real journeys, real change. Here's what our community members have to say.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.author}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="relative"
            >
              <div className="bg-white p-8 rounded-2xl shadow-sm border h-full">
                <Quote className="h-8 w-8 text-primary-200 mb-4" />
                <p className="text-gray-700 mb-6 leading-relaxed">
                  "{testimonial.quote}"
                </p>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">
                      {testimonial.author}
                    </div>
                    <div className="text-sm text-gray-500">
                      {testimonial.location}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
