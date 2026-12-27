/* Порядок глав. Тексты лежат в act0–act5 и more1–more4, а книга собирается по этому списку */
(function () {
  var ORDER = ('closet tape bus kpp run ' +
    'bar talk hike wave post suit school beast camp dawn freq towers ' +
    'line mug flat47 shift park blood shop game senya scorcher lab zimin fire thursday ' +
    'funeral seventh reverse kulik ferry slums vault blind ring first reply ' +
    'klondike square next week3 lena newbie list mast debts olkhovka eve ' +
    'road yard turbine vanya shield katya hall button five hush home').split(' ');
  BOOK.sort(function (a, b) { return ORDER.indexOf(a.id) - ORDER.indexOf(b.id); });
})();
