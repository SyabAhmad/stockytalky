import React from 'react';
import Header from './Header';
import Footer from './Footer';

const AnalysisPage = () => (
  <>
    <Header />
    <section className="bg-gradient-to-br from-dark-900 via-dark-800 to-primary-900 min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-4">
        <h1 className="text-4xl md:text-5xl font-bold mb-10 text-white text-center tracking-tight">
          Analysis
        </h1>
        <div className="bg-card-bg rounded-xl shadow-lg border border-app-border p-8">
          <p className="text-app-text text-lg text-center">
            Your analysis tools and insights will appear here.
          </p>
        </div>
      </div>
    </section>
    <Footer />
  </>
);

export default AnalysisPage;