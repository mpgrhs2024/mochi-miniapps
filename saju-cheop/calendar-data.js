/* calendar-data.js · 1900~2100년 한국 음력(윤달)과 24절기 시각 표
   - 음력: 1899~1911년은 한국천문연구원 음양력 자료, 1912~2100년은 합삭·중기 계산값(2050년까지 연구원 자료와 모두 같음)
   - 절기: 한국 표준시(UTC+9) 분 단위 시각. 1920~2020년은 한국천문연구원 표, 나머지는 JPL 천체력(DE421, DE405) 계산값
     (같은 계산을 1920~2028년에 해 보면 2,616개 가운데 2,590개가 연구원 표와 같고, 26개는 1분 차이다)
   날짜 번호 = 1970년 1월 1일부터 센 날수, 분 번호 = 같은 날 0시(UTC+9)부터 센 분 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CalData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FIRST = 1899, LAST = 2100;           // 음력 연도 범위
  const FIRST_DAY = -25892;                  // 음력 1899년 1월 1일(양력 1899-02-10)
  // 한 해에 세 글자: 앞 13bit는 달마다 큰달(30일) 여부, 뒤 4bit는 윤달 번호
  const LUNAR =
    'QVMidkLEgWJchnpJbkQDUgQkIKYRJsjQyLEgpGOQtsPeocJhQIwIKYROqRiYpUHUcwTvUnrpOHUEFMgrYKRsUkAspOWDkTvqHpsPiYcRxQWoKRsWKrLBsi' +
    'KPQAwHrEPjqOOYRPEpUkRgwREwoNOQBcgDbHrkQIwgWtUmoUiYsSrUGooOAQBsIEQQLaQVMKRMWJgWJcVhcTDXQDUgQnIKYRJsjRBLEgKqohoEPeocOgEC' +
    'oIKoROuUkAUcwpGMTvUnruPiIEFcgraKRsUkAspRWDkTvkPiLPiYcSARKIKRsWUlLBsJxsgCMHrEPjkgRuFIwpVDRgwREwoNRQBcHrkPkTQIwgqhIqYUio' +
    'sTJUGoQBcgEEIEQQLUgqaKRMWJiWJcVhcTDZTEwIFcQVPROojRHLEgQtshoGPeoHDkIFxILUROopUCUcwsHrTvUPfUfQlEFcIhcUkDWKospUWDkTvkPiOP' +
    'iYHQwKIUKSIWUgWDnJxsgDbHrEPjkgRxIKYRIgjOMREwoNUQBcHrkPpSQLUIeIRhQUioUGooNvTDEgEXIEQQLUgtBKRMWJcttwJbUTDsTJsIFcQVSROoLE' +
    'gWJgQtsJbkfJvHDk';
  // 한 절기에 두 글자: 평균 시각에서 벗어난 분. 1899년 소한부터 2101년 동지까지
  const YEAR_MIN = 525948.768;
  const TERM_BASE = [-36810357, -36789155, -36767897, -36746544, -36725054, -36703401, -36681564, -36659536, -36637322, -36614943, -36592433, -36569828, -36547179, -36524535, -36501951, -36479473, -36457137, -36434977, -36413001, -36391213, -36369610, -36348162, -36326841, -36305604];
  const TERM =
    'YPYOYZYhZBZQZqaGadarbLbTbZbXbQbGamaYZyZdZGYsYbYVYNYTYUYlYwZUZlaLaZawbIbYbZbbbSbJaqaZaCZcZKYqYdYSYNYOYUYgYwZQZnaIafavbQ' +
    'bXbibabYbHauaZaGZeZPYuYlYYYXYVYdYmZEZUZraKafavbLbVbXbXbLbEahaWZwZfZKYzYkYiYbYjYiYzZHZeZsaRadaybKbXbabYbRbFapaXaFZeZRYx' +
    'YqYeYfYeYmYuZLZZZwaLaiatbPbUbgbabYbKawaeaKZlZUZDYrYjYgYjYpZBZQZiaCaYaobGbTbfbfbhbUbOarafaFZlZQZDYoYkYdYlYoZFZRZpaGaeat' +
    'bLbZbhblbfbabJawabaLZjZYZDYxYkYnYlYvZBZUZhaGaUarbBbVbabhbcbWbLauahaLZsZZZNYzYvYoYtYuZIZSZmaCaZambHbSbhbhbjbYbQavahaKZo' +
    'ZWZHYvYnYjYnYrZDZQZjaCaXaqbFbYbfbobgbebObBaeaNZkZYZDYxYlYnYmYwZEZXZkaHaWapbBbRbZbcbabQbIanacaCZkZPZFYqYoYiYqYrZIZRZnaA' +
    'aYaibCbLbXbYbYbPbGaqaaaIZjZVZCYtYhYfYfYmYvZKZZZvaLagarbLbQbbbUbTbFauacaLZmZYZFYvYkYhYgYmYuZJZZZuaNafavbIbTbUbVbJbDahaY' +
    'ZzZiZOZDYoYlYdYkYjYzZHZdZraOabaubGbQbTbPbJawaiaQaBZbZSYzYvYjYlYiYqYvZKZUZpaBaVadaxbBbLbFbDasaeaRZyZfZQZDYtYoYlYpYrZCZL' +
    'ZcZqaJaUalavbIbJbMbCaxaeaUZxZeZMZAYnYjYdYjYmZAZKZdZtaMabapbDbJbQbKbIauajaQaCZcZSYyYtYhYjYiYsYzZRZdZzaLaeambCbGbJbEawao' +
    'aWaNZrZcZLZCYpYnYhYpYpZEZMZhZuaQaZarazbLbJbIayaqaaaNZvZbZPZAYsYkYjYkYoYyZKZZZsaIaaambEbJbTbLbKavalaSaDZfZUZCYwYmYnYmYt' +
    'ZAZPZcZxaMaeasbGbQbSbRbGbAafaVZwZfZMZCYoYnYhYqYqZHZPZlZxaUaeawbGbSbTbSbLbAamaWaFZhZWZEYzYoYpYoYvZCZQZcZwaIaaaibBbFbPbJ' +
    'bJazaoabaKZqZcZOZEYvYtYtYxZFZQZfZvaNaaapbBbNbObSbJbHapahaLZvZdZSZEYzYrYwYvZIZPZiZvaQadatbGbPbVbRbPbDauadaRZtZlZSZOZCZD' +
    'YzZHZLZaZiaCaMaealbDbGbNbIbDavahaYaGZrZeZWZMZJZFZKZKZVZbZraBaTaaaqaxbJbIbLbBaxahaZaHZrZeZTZKZFZCZGZHZRZZZnaBaPabalbAbE' +
    'bNbHbJawapaYaNZpZiZQZMZCZFZDZMZRZgZqaJaUakatbGbLbNbKbCawafaXaCZoZXZQZDZDYxZFZFZVZcZwaGabaiaybEbObMbKbBasaeaSaDZkZbZNZJ' +
    'ZBZBZAZGZMZYZjaAaMacaiazbAbJbAbAanaeaQaEZkZcZPZJZCZBZBZFZLZWZiZxaLaYalawbGbGbIayauabaUZyZkZTZLYyYxYrYzYxZLZQZjZtaNaXan' +
    'axbHbKbHbEasahaRaEZgZYZGZDYsYvYuZDZIZWZfZyaGaXacasaubBavatajaXaMZwZfZTZIZAYvYsYwYzZJZRZgZraHaPadakavauaxaoamaWaQZyZjZV' +
    'ZKYzYuYoYrYqZBZHZXZjZzaKaWakaqaxatauajaeaPaFZjZdZLZHYvYxYsYzZBZOZWZpZzaRaYaoasaxauaoajaUaOZwZjZVZOZDZCYvZBYzZLZPZfZoaG' +
    'aMacajavatavanaiaUaLZxZiZZZPZKZEZDZEZFZLZSZbZnZxaJaQafaharamaoaeaZaMaEZlZgZSZQZIZKZIZOZRZbZiZwaEaPaXaiapasauananaXaUaA' +
    'ZpZaZUZIZIZCZKZIZVZZZqZyaPaVajapayazayauanaeaTaIZpZjZVZSZJZLZKZSZXZjZsaIaPadagauasazaqapafaXaNaDZoZhZYZUZQZPZRZUZbZkZv' +
    'aGaSaaalarazaxazapanaXaUaCZsZgZaZRZQZKZQZOZZZcZsaAaQaYakaubAbFbBbAapajaVaMZrZnZYZXZNZQZOZVZYZlZraJaQagakazbBbHbBaxapac' +
    'aUaDZqZdZWZOZNZKZRZSZeZkZzaIaXacaqavbFbDbFawasadaXaHZtZiZZZSZOZLZOZPZYZeZqaAaLaVacaoarazatawamaiaWaOZvZqZcZZZPZQZMZSZU' +
    'ZfZlaAaIaVacaoauayaxasaradaaaIZyZkZeZSZQZIZOZKZVZXZnZuaLaRagamaxaxayasanadaVaKZuZoZcZYZRZSZRZUZXZfZmZyaFaRaUaiaiaqajak' +
    'aaaVaLaDZoZkZaZZZTZUZUZXZbZiZoZyaFaMaTabaiaialadaeaQaPZyZqZeZaZQZRZLZRZOZZZZZnZraFaIaTaZahakaiaiacaXaNaFZnZkZWZVZLZOZL' +
    'ZSZUZfZkaAaEaRaTagafalaeadaVaNaGZuZiZaZTZNZKZJZNZPZXZeZpZyaLaPaZadalahajaZaYaKaHZtZkZcZXZRZPZLZPZNZVZXZiZpaAaGaNaWaZaf' +
    'aaabaSaPaEZzZiZhZVZWZNZQZMZSZSZbZeZsZwaJaNaaadaiagacaZaNaJZuZkZZZVZMZMZHZOZMZWZYZlZraFaIaVaaakajamafadaRaLZzZlZeZVZRZN' +
    'ZMZOZRZXZeZmZvaCaKaNaYaYafaYabaSaPaFZzZjZhZWZWZPZSZRZWZZZiZmZyaDaMaQaYadaeafaaabaQaQaCZvZjZgZVZVZNZTZOZYZYZmZqaEaHaSaY' +
    'agaiaiahadaYaSaMZxZuZiZhZYZZZVZYZZZiZmZzaEaQaSagafanagagaZaTaMaFZtZpZjZgZcZcZdZeZjZoZvaCaLaPaXacakaialadadaQaQaDZxZpZo' +
    'ZiZjZfZlZhZpZnZxZzaIaKaRaXacahaeagabaZaQaNZyZyZnZqZiZmZjZpZoZxZyaJaKaUaUagagamajaiafaXaVaKaBZsZoZhZhZdZiZhZqZtaEaJaUaW' +
    'afahaqamapaiaiaXaVaKaBZvZpZlZiZgZkZkZrZuaDaJaQaVaYagaeajabadaUaSaJaHZtZuZlZoZhZmZkZpZpZxZzaKaMaUaWaeagahagabaaaQaQaDZy' +
    'ZoZnZfZhZbZhZcZlZkZvZxaJaKaVaYahahaiaeacaUaPaHZvZrZjZhZcZdZcZfZhZoZsaCaGaPaQabaaaiaaacaTaPaHaBZnZkZcZbZXZZZZZdZgZmZraA' +
    'aFaKaOaTaZaYaaaTaVaJaKZxZrZiZhZYZaZTZZZTZcZaZkZlZvZvaDaHaNaPaPaQaNaMaHaFZrZsZhZiZZZcZXZaZYZfZfZqZqaAZzaMaLaTaPaRaNaJaH' +
    'aAZrZmZiZdZaZWZXZVZZZbZhZmZuZwaFaIaRaOaTaMaOaEaGZwZrZmZkZfZgZcZgZcZiZgZnZoZuZvZyaEaFaJaEaHaBaBZuZvZjZnZfZlZfZlZhZmZkZq' +
    'ZoZvZtZzZxaFaEaIaHaGaHaAaCZtZpZjZjZdZgZcZiZeZmZkZtZsaBZyaGaGaOaMaPaLaNaHaHaBZtZrZmZkZhZhZiZjZnZrZwaDaGaLaKaSaPaUaMaOaG' +
    'aGZzZyZnZpZiZlZgZkZjZoZpZwZzaHaKaPaPaUaWaUaTaNaOaDaGZwZuZoZrZlZpZkZqZkZsZpZyZxaGaEaMaNaTaTaTaRaPaMaIaGZwZyZrZuZpZtZrZt' +
    'ZtZyZyaGaGaNaMaYaWaeaYabaVaRaNaHZyZvZqZpZnZoZpZqZuZxaCaHaNaPaUaYafadahaaadaSaUaJaEZxZwZqZtZpZvZraAZyaGaGaMaLaPaSaUaXaT' +
    'aWaRaSaMaMaAaDZuZyZrZwZsZxZvaBaAaIaGaNaJaTaRaWaTaVaUaRaTaMaHaCaAZvZuZpZrZnZrZqZwZxaFaEaMaNaVaTaYaUaYaSaVaPaKaHaEaAZyZv' +
    'ZwZsZuZtZyaBaFaIaJaQaPaVaOaSaMaNaHaJZyaCZwaAZvZzZvZzZwaAZyaEaCaHaFaLaMaOaNaLaNaGaKaCaBZxaAZwaAZvaAZuZzZtZyZtZzZtZyZxaE' +
    'aDaGaFaIaGaHaGZzaBZwZyZvZxZvZwZvZxZwZzZxaAZwaEaBaIaCaHaDaFaCaBZtZvZqZrZoZrZqZsZtZwZxaCaDaEaFaGaJaGaIaDaHZzaFZwZwZsZvZq' +
    'ZuZpZwZqZxZsZzZwaCZwZzZyaAZyZwZwZtZtZsZuZmZsZoZuZqZvZsZvZsZwZtZzZuZzZtaBZxaCZwZyZwZuZvZsZoZoZoZnZoZnZoZmZoZnZqZqZuZsZw' +
    'ZwaDaAaFZzaEZwaBZtZrZoZpZmZoZnZrZnZsZqZvZuZyZxZyaBaBaEZzaCZwZyZsZuZjZpZiZoZjZpZmZsZqZwZtaAZwaAZvaCaAaCaAZzaBZwaAZuZtZq' +
    'ZsZoZrZmZqZlZqZlZqZnZsZnZsZqZxZvaAZyaDaBaFaDaAaBZyZyZwZuZuZrZrZqZqZsZsZuZsaAZyaFaAaGaCaFaDaGZyaDZxaBZwZzZwZxZtZwZuZyZx' +
    'ZzZzaEaGaGaIaFaKaEaLaEaGaDaIaEaJaEaKaDaIaAaFZyaCZuZxZvaAZyZzaAaBaCaDaGaBaHaFaMaJaOaMaOaLaMaHaJaCaDZvaCZxaEZzaFaEaHaJaJ' +
    'aFaIaHaIaIaJaJaIaIaIaHaHaHaDaDaDaHaEaJaFaNaHaQaKaLaJaMaJaMaIaNaIaNaJaOaKaOaJaJaJaIaIaDaFaCaFaDaIaBaJaEaMaHaPaLaPaLaQaL' +
    'aQaKaNaGaMaGaJaEaEaEaCaGaEaFaGaKaJaMaKaNaHaJaEaGaBaEZxaAZyaDaAaEaAaGaCaJaHaGaIaKaLaNaMaNaJaKaGaGaDaCaAZyaDaBaGaBaHaCaG' +
    'aDaGZyaFaAaGaCaHaEaHaDaGaBaFaAaCZxaCaBaDaDaBaFaBaHaBaCZzaEaBaGaDaJaDaJaCaGZyaBZsZuZpZtZpZsZrZvZvZzaBZyaEaDaHaFaHaGaFaD' +
    'aCZyZzZtZsZlZqZkZrZlZsZrZwZyaDZyaEaCaFaCaDaAZyZvZuZqZrZoZmZlZmZoZnZrZoZwZsaCZzaDaCaHaEaJaDaHZzaCZuZxZqZsZlZmZkZmZlZjZk' +
    'ZkZnZoZtZoZyZxaFaDaKaHaJaEaEZxZyZqZqZhZmZgZlZgZkZkZmZqZrZsZxaBaDaGaHaJaFaEZzZxZrZoZgZfZbZgZcZiZfZpZmZxZvZyaAaFaFaJaHaL' +
    'aFaIaBaBZwZuZoZlZlZjZmZiZoZmZsZsZzZtaCZyaGaCaIaEaHaDaGaAaDZwZxZqZtZpZrZoZoZsZqZyZxaAaBaHaHaMaJaOaIaMaEaGZzaAZpZqZkZnZi' +
    'ZkZhZnZmZuZxZyaFaIaNaPaSaSaPaOaKaGaDZyZvZoZrZmZrZlZsZqZxZyaEaAaJaHaOaMaQaNaOaJaJaCaDZwZvZqZtZtZtZwZvaCZzaJaFaKaJaPaNaT' +
    'aPaVaNaRaJaMaDaFZvZwZsZuZsZsZtZvZyaBaFaCaKaJaQaOaTaRaSaPaPaJaKaCaAZrZvZoZuZoZvZvaAaEaJaIaPaRaUaUaVaUaQaNaJaEaAZwZqZnZk' +
    'ZnZlZqZpaAZzaMaMaSaTaaaYacaXaaaQaRaHaHZyZxZpZoZnZoZpZoZtZuaBaEaMaJaUaSabaWabaWaXaPaPaFaGZwZwZnZsZnZrZoZsZvZxaFaHaLaQaX' +
    'aZaeadagaaaZaQaMaCZyZmZkZdZgZbZgZeZnZnZzaBaHaNaUaZaeagajaeacaUaPaHaAZrZiZhZcZgZbZkZkZuZxaHaEaQaPaYaVabaXaZaSaSaIaHZxZt' +
    'ZkZkZgZgZgZhZpZpaCaCaJaLaTaTaaaWabaTaXaNaOaFaEZrZqZiZiZcZcZbZfZhZoZuZwaGaKaSaTaXaXaWaTaQaKaHZyZuZjZkZcZfZXZdZbZhZlZtZu' +
    'aFaIaRaRaVaTaRaLaIaAZvZoZhZbZZZZZWZaZYZhZfZtZsaAaDaMaNaUaSaXaOaQaFaEZtZrZgZfZbZcZbZbZeZgZlZoZwZsaDaCaMaKaQaNaPaJaJaAZz' +
    'ZpZnZcZgZZZeZaZgZiZmZtZwZyaEaIaMaPaQaRaNaMaFaBZtZoZcZYZRZTZOZUZSZdZeZsZuaCaHaPaRaWaTaWaOaOaEaBZrZmZcZWZUZQZTZQZZZbZmZr' +
    'aDaBaPaOaXaTaYaRaRaHaFZuZtZhZfZVZYZUZXZXZbZiZmZzaCaKaPaYaZafabaeaVaUaIaGZuZrZeZcZUZXZSZWZVZdZfZrZxaDaNaUacagajajafabaT' +
    'aLaDZtZkZZZZZRZWZQZZZaZkZqaBaCaRaUafafalahahaYaUaIaCZpZhZWZUZRZQZUZVZhZjaAaDaNaSadafanakaqahaiaWaUaGaCZnZkZcZcZZZaZcZh' +
    'ZoZwaGaIaVaXahahamakakaeabaSaPaDZyZlZnZdZhZbZhZiZqZxaGaKaVabajanaqaqanaiabaUaLaDZrZkZdZbZWZZZWZhZhZxaBaMaTafajasarawan' +
    'anaaaWaJaDZpZjZdZaZaZYZeZhZqZwaHaHaWaXajaiapakalacaZaNaKZwZrZfZhZaZeZcZhZmZraCaHaNaTacafalalaoaiahaYaUaJaDZoZkZbZcZVZa' +
    'ZYZhZjZwaAaHaPaXadaiajamahafaXaRaIZzZoZdZaZTZVZQZZZaZlZsaFaGaVaWahafakafaeaUaQaDZyZkZeZSZRZMZNZOZSZdZhZyaDaOaUafaganaj' +
    'alaaaZaLaHZsZoZYZWZOZQZMZPZRZZZfZqZzaEaRaWafahalaiaeaXaQaGZyZmZfZSZTZLZQZLZUZVZfZnZzaDaRaXaiakapanakacaUaHZxZjZXZMZFZD' +
    'YzZEZEZSZUZnZraFaMaaaeapamasaiahaSaNZwZoZWZOZFZDZBZCZIZPZaZkZyaBaQaTafaeakagagaXaSaFZzZjZdZNZNZEZIZEZMZSZbZoZyaGaRaaag' +
    'akamamagacaTaMaAZsZdZVZLZJZCZFZDZOZRZiZoaAaKaXaeamamaqaiagaUaOaAZrZdZTZNZGZGZBZJZLZXZfZuZyaRaVakakaramalaaaUaEZyZhZZZL' +
    'ZKZDZFZEZJZSZYZoZwaHaQadaiaqapasajahaTaMZwZpZYZTZKZLZGZLZLZWZaZoZwaDaPaXagakanaoakagaXaPaFZsZiZVZTZKZOZJZTZVZiZpaDaGaW' +
    'abanaoavasaraiacaOaFZpZeZQZLZFZDZGZIZWZbZvaBaQaYanarbAaxbBaqapaZaTaBZuZbZUZKZJZFZIZNZXZiZvaJaQagalaxaxbBawasaiaaaMaEZo' +
    'ZgZRZSZIZOZJZTZYZlZxaKaTaiaqbAbEbGbEazaragaUaIZvZgZVZNZKZFZJZIZVZYZsZyaNaYaoavbGbHbMbDbBaladaLaAZhZWZNZHZGZEZMZRZeZpaF' +
    'aLaeakazbAbIbEbDasalaUaLZrZgZOZMZCZEZCZKZUZeZvaGaSaeaqaxbEbEbGayavahaZaJZzZgZYZMZLZEZIZHZUZZZraAaMaYakasazbAbCavasagaY' +
    'aLZzZlZYZSZJZJZEZMZOZcZlaBaHaaahawaxbGbCbAapaiaRaIZpZeZNZIZAYyYyZAZMZSZlZuaKaVamasbDbCbGawatacaUaAZqZWZOZCZBYwZAZDZNZW' +
    'ZlZxaGaVaeapataxavaqaiaYaKZzZiZXZHZGYwZBYxZIZMZaZlZzaGaWadaparawataqahaZaLZzZjZVZHYzYuYpYtYuZIZMZhZoaEaOaeajauatazaoam' +
    'aWaOZvZlZQZGYuYqYmYnYtZCZQZeZvaDaXadararaxaqanaaaRZzZpZVZLYsYrYhYlYiYtZCZQZhZwaJaZalaubAbAazaqahaSaGZpZcZKZBYqYpYjYpYq' +
    'ZEZKZfZqaGaTajarbAbAbDasaoaXaNZvZhZPZDYvYoYpYmYwZBZQZbZvaCaYagaybBbKbGbEaraiaNaBZeZQYwYrYgYhYgYnZAZKZfZsaJaXapaxbJbLbP' +
    'bFbBakaZaEZqZTZIYtYqYjYpYsZHZRZkZzaMacaoazbGbJbJbDawakaXaIZsZcZLZGYuYxYsZDZIZZZlaFaOaiarbGbJbQbMbJayaqaaaPZwZhZQZHYzYu' +
    'YuYvZIZOZkZuaNaaatbBbObObUbJbHapahaMaAZeZTZFZBYvYvYzZIZUZkaBaMagarbGbKbSbObKazaoaWaKZpZcZJZGYvYzYvZGZNZcZraHaSakawbIbO' +
    'bSbQbLbBapaaaKZuZcZQZFZDYxZCZDZSZYZtaCaSadaubAbLbKbPbFbCamadaKZxZdZRZGZAYzYyZGZOZdZqaJaQalasbIbKbSbMbKaxaoaUaIZlZXZCYy' +
    'YmYoYmYvZHZUZpaFaValbBbKbSbSbTbIbAajaWaBZmZQZFYrYpYjYpYsZJZTZqaEaValbAbJbQbPbPbEavaeaQZyZhZQZAYuYlYoYlYxZEZWZkaGaQaoax' +
    'bObQbXbRbNayanaRaDZfZQYwYoYeYcYdYiYwZGZdZpaJaZatbDbQbRbWbKbFalaZaAZkZKYxYgYcYVYZYdYrZFZZZraGabaobEbKbPbNbHawaiaQZyZbZK' +
    'YoYhYUYXYTYgYoZIZZZuaHaeaqbFbJbQbNbIavajaQaAZgZNYvYkYdYXYaYbYrYzZYZkaFaUaoawbJbIbObCazagaWZzZmZOZBYnYgYaYaYgYpZEZUZpaA' +
    'aZakbDbIbRbNbKavakaOaAZbZLYoYiYUYVYRYbYkZAZTZmaDaYapbDbNbRbRbJbAajaSZyZfZIYtYfYbYUYaYcYuZDZbZoaGaWaoazbKbLbPbEazagaTZy' +
    'ZhZMYwYmYeYeYcYoYwZOZdZzaIagapbHbJbSbNbMayapaUaHZiZSYvYoYbYaYZYgYtZFZcZraLabaubEbQbRbVbKbFanaaaDZoZOZAYjYfYXYcYfYvZIZg' +
    'ZyaQakazbMbTbVbTbKazajaRZyZeZLYsYlYZYcYZYnYwZRZiaHaUatbFbWbZbgbabUbEaraVaFZiZRYyYpYhYeYhYlZCZMZlZzaValbHbQbebdbibVbPau' +
    'ahaIZsZSZEYpYkYfYiYoZBZQZjaEaTarbFbYbebmbjbebQbCafaMZlZSYtYlYXYZYWYjYuZNZiaFaWatbJbZbibnbmbfbTbDajaOZrZTZAYlYeYXYdYhZB' +
    'ZMZoaDaZaqbKbUbgbfbjbWbQawaiaKZtZUZEYqYhYeYdYnYxZQZiaHaUaubGbZbdbmbhbdbObDagaRZqZZYzYrYcYbYWYeYqZEZbZuaPakbFbTbgbjblbb' +
    'bTazajaLZrZQZAYiYcYTYXYZYqZBZbZsaNaibCbPbabdbebTbJapaXaAZeZIYoYdYSYTYQYeYnZIZZZyaKalaxbRbVbebYbVbFasaUaDZdZKYoYfYUYSYT' +
    'YZYoZAZZZoaJaaavbFbSbTbYbMbHamaZaAZjZHYsYaYVYNYRYWYmZBZXZsaJagavbLbT';
  const TERM_NAME = ['소한', '대한', '입춘', '우수', '경칩', '춘분', '청명', '곡우', '입하', '소만', '망종', '하지',
    '소서', '대서', '입추', '처서', '백로', '추분', '한로', '상강', '입동', '소설', '대설', '동지'];

  const at = (s, i) => { const c = s.charCodeAt(i); return c > 96 ? c - 71 : c - 65; };
  const mod = (a, n) => ((a % n) + n) % n;

  // 양력 날짜 ↔ 날짜 번호
  function dayNo(y, m, d) {
    if (m <= 2) y--;
    const era = Math.floor(y / 400), yoe = y - era * 400;
    const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
  }
  function civil(n) {
    n += 719468;
    const era = Math.floor(n / 146097), doe = n - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153), m = mp < 10 ? mp + 3 : mp - 9;
    return { y: yoe + era * 400 + (m <= 2 ? 1 : 0), m, d: doy - Math.floor((153 * mp + 2) / 5) + 1 };
  }
  function validSolar(y, m, d) {
    if (![y, m, d].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || d > 31) return false;
    const c = civil(dayNo(y, m, d));
    return c.y === y && c.m === m && c.d === d;
  }

  // 음력 한 해의 달 목록. starts[i]는 각 해 1월 1일의 날짜 번호
  const YEARS = [];
  for (let y = FIRST, day = FIRST_DAY; y <= LAST; y++) {
    const i = (y - FIRST) * 3, n = at(LUNAR, i) * 2704 + at(LUNAR, i + 1) * 52 + at(LUNAR, i + 2);
    const leap = n & 15, months = [];
    for (let k = 0, m = 0; k < (leap ? 13 : 12); k++) {
      const isLeap = leap > 0 && k === leap;
      if (!isLeap) m++;
      const days = n >> (k + 4) & 1 ? 30 : 29;
      months.push({ m, leap: isLeap, start: day, days });
      day += days;
    }
    YEARS.push({ y, leap, months, start: months[0].start, end: day });
  }
  const lunarYear = y => YEARS[y - FIRST] || null;

  function toLunar(n) {                      // 날짜 번호 → 음력
    if (n < YEARS[0].start || n >= YEARS[YEARS.length - 1].end) return null;
    let i = Math.min(YEARS.length - 1, Math.max(0, Math.floor((n - FIRST_DAY) / 365.2422)));
    while (YEARS[i].start > n) i--;
    while (YEARS[i].end <= n) i++;
    const x = YEARS[i].months.find(k => n < k.start + k.days);
    return { y: YEARS[i].y, m: x.m, d: n - x.start + 1, leap: x.leap };
  }
  function lunarToDay(y, m, d, leap) {       // 음력 → 날짜 번호. 없는 날짜면 null
    const ly = lunarYear(y), x = ly && ly.months.find(k => k.m === m && k.leap === !!leap);
    return x && Number.isInteger(d) && d >= 1 && d <= x.days ? x.start + d - 1 : null;
  }

  // y년 k번째 절기(0 소한 ~ 23 동지)의 분 번호
  function term(y, k) {
    const i = ((y - FIRST) * 24 + k) * 2;
    return Math.round((y - 1900) * YEAR_MIN + TERM_BASE[k]) + at(TERM, i) * 52 + at(TERM, i + 1);
  }
  const dayGanji = n => mod(n + 17, 60);     // 날짜의 60갑자 번호(갑자 = 0)

  return { dayNo, civil, validSolar, lunarYear, toLunar, lunarToDay, term, dayGanji, TERM_NAME, mod };
});
