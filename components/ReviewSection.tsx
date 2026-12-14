import React, { useState } from 'react';
import { Review } from '../types';

interface ReviewSectionProps {
  productId: number;
  reviews: Review[];
  onAddReview: (review: Omit<Review, 'id' | 'date'>) => void;
}

const ReviewSection: React.FC<ReviewSectionProps> = ({ productId, reviews, onAddReview }) => {
  const [userName, setUserName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName || !comment) return;

    setIsSubmitting(true);
    setTimeout(() => {
      onAddReview({ productId, userName, rating, comment });
      setUserName('');
      setRating(5);
      setComment('');
      setIsSubmitting(false);
    }, 400);
  };

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  return (
    <div className="mt-8 pt-8 border-t border-white/[0.08]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h4 className="text-xl font-bold text-white mb-1 font-display">Buyer Inspection Feedback & Reviews</h4>
          <div className="flex items-center gap-3">
            <div className="flex text-[#E99A26]">
              {[...Array(5)].map((_, i) => (
                <svg
                  key={i}
                  className={`w-4 h-4 ${i < Math.round(Number(averageRating)) ? 'fill-current' : 'text-slate-600'}`}
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="text-xs text-slate-300 font-mono">{averageRating} / 5.0 ({reviews.length} verified consignments)</span>
          </div>
        </div>
        
        <button 
          onClick={() => document.getElementById('review-form')?.scrollIntoView({ behavior: 'smooth' })}
          className="px-4 py-2 bg-[#142A50] hover:bg-[#102647] text-slate-200 border border-white/10 rounded-xl text-xs font-bold transition-all"
        >
          Post Consignment Review
        </button>
      </div>

      {/* Reviews List */}
      <div className="space-y-4 mb-8">
        {reviews.length > 0 ? (
          reviews.map((review) => (
            <div key={review.id} className="bg-[#102647]/50 p-5 rounded-2xl border border-white/[0.06]">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-bold text-white text-sm">{review.userName}</p>
                  <p className="text-[11px] text-slate-400 font-mono">{new Date(review.date).toLocaleDateString()}</p>
                </div>
                <div className="flex text-[#E99A26]">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className={`w-3.5 h-3.5 ${i < review.rating ? 'fill-current' : 'text-slate-600'}`}
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{review.comment}</p>
            </div>
          ))
        ) : (
          <div className="text-center py-8 bg-[#102647]/30 rounded-xl border border-dashed border-white/10">
            <p className="text-xs text-slate-400">No consignment reviews yet for this lot.</p>
          </div>
        )}
      </div>

      {/* Review Form */}
      <div id="review-form" className="bg-[#102647]/70 p-6 rounded-2xl border border-[#C86D78]/25">
        <h5 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Submit Consignment Review</h5>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">Importer / Buyer Name</label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 bg-[#071426] border border-white/10 rounded-lg text-xs text-white outline-none focus:border-[#C86D78]"
                placeholder="e.g. David Vance (Atlantic Apparel UK)"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">Consignment Rating</label>
              <div className="flex items-center gap-2 h-9">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`transition-all ${star <= rating ? 'text-[#E99A26]' : 'text-slate-600'}`}
                  >
                    ★
                  </button>
                ))}
                <span className="text-xs text-slate-400 font-mono ml-2">{rating} Star Quality</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">Feedback & Inspection Comments</label>
            <textarea
              required
              rows={3}
              className="w-full px-3 py-2 bg-[#071426] border border-white/10 rounded-lg text-xs text-white outline-none focus:border-[#C86D78] resize-none"
              placeholder="State delivery observations, fabric quality, and compliance feedback..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 bg-[#C86D78] hover:bg-[#d97c88] text-white rounded-lg font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Recording Review...' : 'Submit Consignment Review'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReviewSection;
