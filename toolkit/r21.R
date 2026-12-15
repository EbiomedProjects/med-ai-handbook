dat <- read.csv("questionnaire.csv", check.names = FALSE)
if (anyDuplicated(names(dat))) stop("Duplicate column names")
if (any(grepl("^item[0-9]+$", names(dat)))) stop("请核对列名，示例使用 q1 至 q5，请勿混用 item 和 q")
items <- grep("^q[0-9]+$", names(dat), value = TRUE)
if (length(items) < 2) stop("至少需要两个 q 条目")
if (!all(vapply(dat[items], function(x) is.numeric(x) || all(is.na(x)), logical(1)))) stop("Non-numeric responses")
if (any(!is.na(as.matrix(dat[items])) & !(as.matrix(dat[items]) %in% 1:5))) stop("本例按 1–5 分计分；先核对量表范围")

reverse <- c("q3", "q7", "q11")
for (v in intersect(reverse, items)) dat[[v]] <- 6 - dat[[v]]

# 按量表手册修改：这里示例要求至少完成 80% 的条目
min_answered <- ceiling(0.8 * length(items))
dat$n_answered <- rowSums(!is.na(dat[items]))
dat$eligible <- dat$n_answered >= min_answered

if (!any(dat$eligible)) stop("No eligible respondents. Check missing answers.")
score <- function(cols) {
  if (!length(cols)) return(rep(NA_real_, nrow(dat)))
  n_ok <- rowSums(!is.na(dat[, cols, drop = FALSE]))
  out <- rowMeans(dat[, cols, drop = FALSE], na.rm = TRUE)
  out[n_ok < ceiling(0.8 * length(cols))] <- NA_real_
  out
}
dat$total <- score(items)
dat$dim1 <- score(intersect(c("q1", "q2", "q3", "q4"), items))
dat$dim2 <- score(intersect(c("q5", "q6", "q7", "q8"), items))
dat$total[!dat$eligible] <- NA_real_

alpha <- function(cols) {
  x <- dat[dat$eligible, cols, drop = FALSE]
  x <- x[complete.cases(x), , drop = FALSE]
  k <- ncol(x)
  n <- nrow(x)
  if (k < 2 || n < 2) return(c(alpha = NA_real_, n = n))
  total_var <- var(rowSums(x))
  if (!is.finite(total_var) || total_var <= 0) return(c(alpha = NA_real_, n = n))
  item_var <- sum(apply(x, 2, var))
  c(alpha = k / (k - 1) * (1 - item_var / total_var), n = n)
}

cat("条目数:", length(items), "| 最低作答数:", min_answered, "| 总记录:", nrow(dat), "\n")
cat("全空白记录:", sum(dat$n_answered == 0), "| 低于最低作答数:", sum(!dat$eligible), "\n")
print(rbind(total = alpha(items),
            dim1 = alpha(intersect(c("q1", "q2", "q3", "q4"), items)),
            dim2 = alpha(intersect(c("q5", "q6", "q7", "q8"), items))))

dir.create("outputs", showWarnings = FALSE)
write.csv(dat, "outputs/questionnaire_scored.csv", row.names = FALSE)