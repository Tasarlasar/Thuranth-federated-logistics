// Vercel Serverless Function - Parcels API
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    switch (req.method) {
      case 'GET':
        const { status } = req.query;
        let query = supabase
          .from('parcels')
          .select('*')
          .order('created_at', { ascending: false });

        if (status) {
          query = query.eq('status', status);
        }

        const { data: parcels, error } = await query;
        if (error) throw error;

        return res.status(200).json({
          success: true,
          data: parcels,
          count: parcels.length
        });

      case 'POST':
        const parcelData = {
          ...req.body,
          tracking_number: `TH${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
          status: 'arrived',
          created_at: new Date().toISOString()
        };

        const { data: newParcel, error: createError } = await supabase
          .from('parcels')
          .insert([parcelData])
          .select()
          .single();

        if (createError) throw createError;

        return res.status(201).json({
          success: true,
          data: newParcel
        });

      case 'PUT':
        const { id } = req.query;
        if (!id) {
          return res.status(400).json({
            success: false,
            error: 'Parcel ID is required'
          });
        }

        const { data: updatedParcel, error: updateError } = await supabase
          .from('parcels')
          .update(req.body)
          .eq('id', id)
          .select()
          .single();

        if (updateError) throw updateError;

        return res.status(200).json({
          success: true,
          data: updatedParcel
        });

      default:
        return res.status(405).json({
          success: false,
          error: 'Method not allowed'
        });
    }
  } catch (error) {
    console.error('Parcels API Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
}