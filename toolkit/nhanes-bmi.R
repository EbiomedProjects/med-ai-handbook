# NHANES 2017-2018. Descriptive classroom exercise, no population inference.
# In RStudio open this file. Use Session > Set Working Directory > To Source File Location.
# Set practice to TRUE for a six-person test, FALSE for CDC public files.
practice <- FALSE
folder <- if (practice) "practice-output" else "nhanes-output"

# 1. Local files only. Never send individual records to an assistant.
if (practice) {
  d <- data.frame(SEQN = 1:6, RIDAGEYR = c(19, 20, 39, 40, 60, 80))
  b <- data.frame(SEQN = c(1, 2, 4, 5, 6), BMXBMI = c(20, 24, 27, NA, 30))
} else {
  paths <- c("DEMO_J.XPT", "BMX_J.XPT")
  if (!all(file.exists(paths))) stop("Check getwd() and both .XPT file names.")
  if (!requireNamespace("foreign", quietly = TRUE)) stop("Install the R package foreign first.")
  d <- foreign::read.xport(paths[1])[, c("SEQN", "RIDAGEYR")]
  b <- foreign::read.xport(paths[2])[, c("SEQN", "BMXBMI")]
  print(tools::md5sum(paths))
  stopifnot(nrow(d) == 9254L, nrow(b) == 8704L)
}
stopifnot(!anyNA(d$SEQN), !anyNA(b$SEQN), !anyDuplicated(d$SEQN),
          !anyDuplicated(b$SEQN), all(b$SEQN %in% d$SEQN))

# 2. Keep the demographic denominator, including people without an exam row.
b$has_row <- TRUE
m <- merge(d, b, by = "SEQN", all.x = TRUE)
stopifnot(nrow(m) == nrow(d))
a <- m[!is.na(m$RIDAGEYR) & m$RIDAGEYR >= 20, ]
a$age_group <- cut(a$RIDAGEYR, c(20, 40, 60, Inf), right = FALSE,
                   labels = c("20-39", "40-59", "60+"))
flow <- data.frame(all_people = nrow(d), adults = nrow(a),
                   no_exam_row = sum(is.na(a$has_row)),
                   exam_row_bmi_missing = sum(!is.na(a$has_row) & is.na(a$BMXBMI)),
                   observed = sum(!is.na(a$BMXBMI)))
print(flow)
stopifnot(flow$adults == flow$no_exam_row + flow$exam_row_bmi_missing + flow$observed)

# 3. Summarise each group. Fail visibly on an empty group.
summarise_group <- function(x) {
  v <- x$BMXBMI[!is.na(x$BMXBMI)]
  if (!length(v)) stop("No valid BMI in a group. Check the inputs.")
  data.frame(total = nrow(x), observed = length(v), missing = nrow(x) - length(v),
             mean_bmi = round(mean(v), 2), median_bmi = median(v))
}
tab <- do.call(rbind, lapply(split(a, a$age_group), summarise_group))
tab <- data.frame(age_group = rownames(tab), tab, row.names = NULL)
print(tab)
stopifnot(sum(tab$total) == nrow(a), sum(tab$observed) == flow$observed,
          all(tab$total == tab$observed + tab$missing))
if (practice) {
  stopifnot(flow$adults == 5, flow$observed == 3, all(tab$mean_bmi == c(24,27,30)))
} else {
  stopifnot(flow$adults == 5569, flow$observed == 5175,
            all(tab$observed == c(1574,1638,1963)),
            all(tab$mean_bmi == c(29.38,30.63,29.58)))
}

# 4. Only aggregates leave the workspace. Reruns replace these derived outputs.
dir.create(folder, showWarnings = FALSE)
out <- function(name) file.path(folder, name)
write.csv(flow, out("flow.csv"), row.names = FALSE)
write.csv(tab, out("bmi.csv"), row.names = FALSE)
png(out("means.png"), width = 1350, height = 870, res = 150)
par(mar = c(5, 5, 4, 1))
centres <- barplot(tab$mean_bmi, names.arg = paste0(tab$age_group, "\nn = ", tab$observed),
                   ylim = c(0, 36), col = "#215761", border = NA, las = 1,
                   ylab = "Mean BMI (kg/m^2)", xlab = "Age (years)",
                   main = if (practice) "Practice only" else "NHANES 2017-2018 | Unweighted sample")
text(centres, tab$mean_bmi + 1.3, sprintf("%.2f", tab$mean_bmi))
dev.off()
capture.output(sessionInfo(), file = out("session.txt"))
if (!practice) write.csv(data.frame(file = paths, md5 = unname(tools::md5sum(paths))),
                         out("inputs.csv"), row.names = FALSE)
message("Saved aggregates in ", normalizePath(folder))
