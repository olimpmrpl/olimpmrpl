<?php
// Вставьте ссылку на XML-фид из TopnLab (формат «Яндекс Недвижимость»)
$FEED_URL = '';
header('Content-Type: application/json; charset=utf-8');
$cache = __DIR__.'/cache.json';
if (!$FEED_URL) { readfile(__DIR__.'/objects.json'); exit; }
if (is_file($cache) && time()-filemtime($cache) < 1800) { readfile($cache); exit; }
$xml = @simplexml_load_file($FEED_URL);
if (!$xml) { readfile(is_file($cache) ? $cache : __DIR__.'/objects.json'); exit; }
$out = [];
foreach ($xml->offer as $o) {
  $c = mb_strtolower((string)$o->category);
  $cat = str_contains($c,'участ') ? 'land' : (str_contains($c,'коммерч') || $c=='commercial' ? 'com' :
        (preg_match('/дом|коттедж|дача|таунхаус|house/u',$c) ? 'house' : (preg_match('/квартир|комнат|flat|room/u',$c) ? 'flat' : 'other')));
  if ($cat=='flat' && in_array((string)$o->{'new-flat'}, ['1','true','да','+'])) $cat = 'new';
  $img = []; foreach ($o->image as $i) $img[] = (string)$i;
  $l = $o->location; $rooms = (int)$o->rooms; $area = (string)$o->area->value;
  $out[] = [
    'id' => (string)$o['internal-id'],
    'deal' => preg_match('/аренда|rent/iu',(string)$o->type) ? 'rent' : 'sale',
    'category' => $cat, 'area' => (float)$area, 'rooms' => $rooms, 'price' => (float)$o->price->value,
    'title' => ($rooms ? $rooms.'-комн. ' : '').(string)$o->category.($area ? ", $area м²" : ''),
    'district' => (string)$l->{'sub-locality-name'},
    'address' => trim($l->{'locality-name'}.', '.$l->address, ', '),
    'lat' => (float)$l->latitude, 'lng' => (float)$l->longitude,
    'description' => (string)$o->description, 'images' => $img,
  ];
}
$json = json_encode($out, JSON_UNESCAPED_UNICODE);
file_put_contents($cache, $json);
echo $json;
