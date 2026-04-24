import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { corsHeaders } from "../shared/cors.ts";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { videoId } = await req.json();

    if (!videoId) {
      return new Response(JSON.stringify({ error: 'videoId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const cacheId = `video_${videoId}`;

    // Check Cache
    const { data: cacheHit } = await supabaseClient
      .from('youtube_cache')
      .select('data')
      .eq('id', cacheId)
      .maybeSingle();

    if (cacheHit && cacheHit.data) {
      console.log('Video fetch cache hit for:', videoId);
      return new Response(JSON.stringify(cacheHit.data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const YOUTUBE_API_KEY = Deno.env.get('YOUTUBE_API_KEY');
    if (!YOUTUBE_API_KEY) throw new Error('YOUTUBE_API_KEY is not configured.');

    const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${videoId}&key=${YOUTUBE_API_KEY}`;
    
    const response = await fetch(url);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || 'Failed to fetch from YouTube API');
    }

    if (!result.items || result.items.length === 0) {
      return new Response(JSON.stringify({ error: 'Video not found' }), {
         headers: { ...corsHeaders, 'Content-Type': 'application/json' },
         status: 404,
      });
    }

    const snippet = result.items[0].snippet;
    const contentDetails = result.items[0].contentDetails;
    
    let duration_seconds = 0;
    if (contentDetails?.duration) {
      const match = contentDetails.duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      if (match) {
        const hours = parseInt(match[1] || '0', 10);
        const mins = parseInt(match[2] || '0', 10);
        const secs = parseInt(match[3] || '0', 10);
        duration_seconds = hours * 3600 + mins * 60 + secs;
      }
    }

    const finalData = {
      title: snippet.title,
      description: snippet.description,
      thumbnail: snippet.thumbnails?.high?.url || snippet.thumbnails?.default?.url,
      duration_seconds
    };

    // Store in cache
    await supabaseClient
      .from('youtube_cache')
      .upsert({ id: cacheId, type: 'video', data: finalData });

    return new Response(JSON.stringify(finalData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Get Video Details Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
