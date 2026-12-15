library(pROC)

dat <- read.csv("cohort.csv", colClasses = c(id = "character"))
# One row per participant. Do not pair two independent samples by row number.
required <- c("id", "event", "marker1", "marker2")
if (!all(required %in% names(dat))) stop("Required columns: id, event, marker1, marker2")
ids <- trimws(as.character(dat$id))
if (anyNA(ids) || any(!nzchar(ids)) || anyDuplicated(ids)) stop("Missing or duplicate participant ID")
if (!all(vapply(dat[required[-1]], is.numeric, logical(1)))) stop("Use numeric event and markers")
if (any(!is.na(dat$event) & !dat$event %in% c(0, 1))) stop("event must be 0 or 1")
keep <- complete.cases(dat[required]) & is.finite(dat$marker1) & is.finite(dat$marker2)
cat("Input:", nrow(dat), " Excluded:", sum(!keep), " Paired:", sum(keep), "\n")
dat <- dat[keep, , drop = FALSE]
if (sum(dat$event == 0) < 2 || sum(dat$event == 1) < 2) stop("Need at least two observations per outcome after exclusion")
# The same complete pairs are used for both plots, intervals and the test.
roc1 <- roc(dat$event, dat$marker1, levels = c(0, 1), direction = "<", quiet = TRUE)
roc2 <- roc(dat$event, dat$marker2, levels = c(0, 1), direction = "<", quiet = TRUE)

print(roc1)
print(ci(roc1, of = "auc"))
print(roc2)
print(ci(roc2, of = "auc"))
print(roc.test(roc1, roc2, method = "delong", paired = TRUE))

dir.create("outputs", showWarnings = FALSE)
png("outputs/roc_compare.png", width = 1600, height = 1600, res = 300)
plot(roc1, col = "#3B6EA5", legacy.axes = TRUE, print.auc = TRUE, print.auc.y = .35)
plot(roc2, col = "#B54A3A", add = TRUE, print.auc = TRUE, print.auc.y = .25)
legend("bottomright", legend = c("Marker 1", "Marker 2"),
       col = c("#3B6EA5", "#B54A3A"), lwd = 2)
dev.off()