-- Each request comes from another made-up visitor and asks about another made-up site
math.randomseed(os.time())
request = function()
  local visitor = string.format("10.%d.%d.%d", math.random(0, 255), math.random(0, 255), math.random(1, 254))
  local site = string.format("site%d.com", math.random(1, 1000000000))
  return wrk.format("GET", "/score?domain=" .. site, { ["X-Forwarded-For"] = visitor })
end
