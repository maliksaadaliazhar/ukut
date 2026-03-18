import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { corsHeaders } from "../shared/cors.ts";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { query, type = 'video' } = await req.json();
    
    if (!query) {
      return new Response(JSON.stringify({ error: 'Query is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    // Create a cache id for the specific search
    const cacheId = `search_${type}_${query.toLowerCase().trim()}`;

    // Check Cache First
    const { data: cacheHit } = await supabaseClient
      .from('youtube_cache')
      .select('data')
      .eq('id', cacheId)
      .maybeSingle();

    if (cacheHit && cacheHit.data) {
      console.log('Search cache hit for:', query);
      return new Response(JSON.stringify(cacheHit.data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // Call external API if not cached
    const YOUTUBE_API_KEY = Deno.env.get('YOUTUBE_API_KEY');
    if (!YOUTUBE_API_KEY) {
      throw new Error('YOUTUBE_API_KEY is not configured.');
    }

    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=${type}&maxResults=20&key=${YOUTUBE_API_KEY}`;
    
    const response = await fetch(url);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || 'Failed to fetch from YouTube API');
    }

    // Format output
    const items = result.items.map((item: any) => ({
      id: type === 'video' ? item.id.videoId : item.id.playlistId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.default?.url,
    }));

    // Save to Cache
    // Note: If using Service Role isn't strictly needed because the user makes the request, standard anon user with RLS allows inserts.
    const { error: insertError } = await supabaseClient
      .from('youtube_cache')
      .upsert({ id: cacheId, type: 'search', data: items });
      
    if (insertError) console.error('Cache Insert Error:', insertError);

    return new Response(JSON.stringify(items), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Search Youtube Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
